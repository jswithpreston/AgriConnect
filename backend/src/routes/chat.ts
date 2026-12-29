import { Router, Response } from 'express';
import { z } from 'zod';
import { supabase } from '../config/supabase';
import { AuthRequest, verifyToken } from '../middleware/auth';
import { validate, asyncHandler } from '../middleware/validate';

const router = Router();

const idParam = z.object({ id: z.string().uuid() });
const createConversationSchema = z.object({
  otherUserId: z.string().uuid(),
  listingId: z.string().uuid().optional(),
});
const sendMessageSchema = z.object({
  conversationId: z.string().uuid(),
  text: z.string().trim().min(1).max(2000),
});

const one = <T>(v: T | T[] | null | undefined): T | undefined => (Array.isArray(v) ? v[0] : v ?? undefined);

// GET /chat/conversations
router.get(
  '/conversations',
  verifyToken,
  asyncHandler(async (req: AuthRequest, res: Response) => {
    // req.userId is a UUID produced by our own token, but keep the filter strictly validated.
    const me = z.string().uuid().parse(req.userId);

    const { data: conversations, error } = await supabase
      .from('conversations')
      .select(
        `
        id, farmer_id, buyer_id, listing_id, created_at, updated_at,
        messages(id, text, created_at, sender_id),
        listings(crop, quantity, unit, price, price_per),
        farmer:users!farmer_id(id, name, avatar_url, role),
        buyer:users!buyer_id(id, name, avatar_url, role)
        `
      )
      .or(`farmer_id.eq.${me},buyer_id.eq.${me}`)
      .order('updated_at', { ascending: false })
      // Only the newest message per conversation is needed for the inbox.
      .order('created_at', { referencedTable: 'messages', ascending: false })
      .limit(1, { referencedTable: 'messages' });
    if (error) throw error;

    const ids = (conversations || []).map((c: any) => c.id);
    const unread: Record<string, number> = {};
    if (ids.length > 0) {
      const { data: unreadRows } = await supabase
        .from('messages')
        .select('conversation_id')
        .in('conversation_id', ids)
        .neq('sender_id', me)
        .is('read_at', null);
      for (const row of unreadRows || []) {
        unread[row.conversation_id] = (unread[row.conversation_id] || 0) + 1;
      }
    }

    const formatted = (conversations || []).map((conv: any) => {
      const lastMessage = conv.messages?.[0];
      const listing = one<any>(conv.listings);
      const participants = [conv.farmer, conv.buyer]
        .filter(Boolean)
        .map((u: any) => ({
          id: u.id,
          name: u.name,
          avatar: u.avatar_url,
          role: u.role,
          isOnline: false, // presence is not tracked yet
        }));

      return {
        id: conv.id,
        participants,
        lastMessage: lastMessage
          ? { text: lastMessage.text, timestamp: lastMessage.created_at, senderId: lastMessage.sender_id }
          : null,
        unreadCount: unread[conv.id] || 0,
        listingId: conv.listing_id,
        listing: listing
          ? {
              crop: listing.crop,
              quantity: `${listing.quantity} ${listing.unit}`,
              price: `UGX ${Number(listing.price).toLocaleString('en-UG')}/${listing.price_per}`,
            }
          : undefined,
        updatedAt: conv.updated_at,
      };
    });

    return res.json(formatted);
  })
);

// GET /chat/conversations/:id/messages  (also marks the other party's messages as read)
router.get(
  '/conversations/:id/messages',
  verifyToken,
  validate(idParam, 'params'),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const { id } = req.params;

    const { data: conv } = await supabase
      .from('conversations')
      .select('farmer_id, buyer_id')
      .eq('id', id)
      .maybeSingle();
    if (!conv) return res.status(404).json({ error: 'Conversation not found' });
    if (conv.farmer_id !== req.userId && conv.buyer_id !== req.userId) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    const { data: messages, error } = await supabase
      .from('messages')
      .select('*')
      .eq('conversation_id', id)
      .order('created_at', { ascending: true })
      .limit(500);
    if (error) throw error;

    await supabase
      .from('messages')
      .update({ read_at: new Date().toISOString() })
      .eq('conversation_id', id)
      .neq('sender_id', req.userId as string)
      .is('read_at', null);

    return res.json(
      (messages || []).map((msg: any) => ({
        id: msg.id,
        conversationId: msg.conversation_id,
        senderId: msg.sender_id,
        text: msg.text,
        timestamp: msg.created_at,
        status: msg.read_at ? 'read' : msg.status || 'sent',
      }))
    );
  })
);

// POST /chat/conversations  (one conversation per farmer/buyer/listing)
router.post(
  '/conversations',
  verifyToken,
  validate(createConversationSchema),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const { otherUserId, listingId } = req.body as { otherUserId: string; listingId?: string };
    const me = req.userId as string;

    if (otherUserId === me) return res.status(400).json({ error: 'Cannot start a conversation with yourself' });

    const { data: users } = await supabase.from('users').select('id, role').in('id', [me, otherUserId]);
    const self = users?.find((u) => u.id === me);
    const other = users?.find((u) => u.id === otherUserId);
    if (!self) return res.status(401).json({ error: 'User no longer exists' });
    if (!other) return res.status(404).json({ error: 'User not found' });
    if (self.role === other.role) {
      return res.status(400).json({ error: 'Conversations are between a farmer and a buyer' });
    }

    if (listingId) {
      const { data: listing } = await supabase.from('listings').select('id').eq('id', listingId).maybeSingle();
      if (!listing) return res.status(404).json({ error: 'Listing not found' });
    }

    const farmerId = self.role === 'farmer' ? me : otherUserId;
    const buyerId = self.role === 'buyer' ? me : otherUserId;

    const find = async () => {
      let q = supabase.from('conversations').select('*').eq('farmer_id', farmerId).eq('buyer_id', buyerId);
      q = listingId ? q.eq('listing_id', listingId) : q.is('listing_id', null);
      const { data } = await q.limit(1).maybeSingle();
      return data;
    };

    const existing = await find();
    if (existing) return res.json(existing);

    const { data: conv, error } = await supabase
      .from('conversations')
      .insert([{ farmer_id: farmerId, buyer_id: buyerId, listing_id: listingId ?? null }])
      .select('*')
      .single();

    if (error) {
      // Lost a race against the unique index: return the row that won.
      if (error.code === '23505') {
        const winner = await find();
        if (winner) return res.json(winner);
      }
      throw error;
    }

    return res.status(201).json(conv);
  })
);

// POST /chat/messages
router.post(
  '/messages',
  verifyToken,
  validate(sendMessageSchema),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const { conversationId, text } = req.body as { conversationId: string; text: string };

    const { data: conv } = await supabase
      .from('conversations')
      .select('farmer_id, buyer_id')
      .eq('id', conversationId)
      .maybeSingle();
    if (!conv) return res.status(404).json({ error: 'Conversation not found' });
    if (conv.farmer_id !== req.userId && conv.buyer_id !== req.userId) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    const { data: message, error } = await supabase
      .from('messages')
      .insert([{ conversation_id: conversationId, sender_id: req.userId, text, status: 'sent' }])
      .select('*')
      .single();
    if (error) throw error;

    await supabase
      .from('conversations')
      .update({ updated_at: new Date().toISOString() })
      .eq('id', conversationId);

    return res.status(201).json({
      id: message.id,
      conversationId: message.conversation_id,
      senderId: message.sender_id,
      text: message.text,
      timestamp: message.created_at,
      status: message.status,
    });
  })
);

export default router;
