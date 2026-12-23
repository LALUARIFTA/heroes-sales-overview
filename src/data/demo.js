export function getDefaultData() {
  return {
    orders: [
      { id: 'ORD-9401', customer: 'Elena Vance', email: 'elena.v@example.com', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=120&q=80', product: 'AeroTech Running Jacket', category: 'Apparel', day: 'Thu', amount: 18450, items: 142, status: 'Completed', date: '2026-12-10', payment: 'Visa •• 4242' },
      { id: 'ORD-9402', customer: 'Marcus Thorne', email: 'm.thorne@example.com', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=120&q=80', product: 'Velocity Carbon Runner', category: 'Footwear', day: 'Sat', amount: 16800, items: 98, status: 'Completed', date: '2026-12-10', payment: 'Mastercard •• 8819' },
      { id: 'ORD-9403', customer: 'Clara Chen', email: 'clara.chen@example.com', avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=120&q=80', product: 'Apex 32L Trail Pack', category: 'Gear', day: 'Wed', amount: 12900, items: 84, status: 'Completed', date: '2026-12-09', payment: 'Apple Pay' },
      { id: 'ORD-9404', customer: 'Liam O’Connor', email: 'liam.oc@example.com', avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=120&q=80', product: 'HydroPulse Smart Bottle', category: 'Accessories', day: 'Mon', amount: 9600, items: 165, status: 'Completed', date: '2026-12-09', payment: 'Visa •• 1091' },
      { id: 'ORD-9405', customer: 'Sofia Rossi', email: 'sofia.r@example.com', avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=120&q=80', product: 'Kinetic Compression Set', category: 'Apparel', day: 'Fri', amount: 14200, items: 118, status: 'Processing', date: '2026-12-08', payment: 'Stripe Link' },
      { id: 'ORD-9406', customer: 'Daniel Kim', email: 'dkim@example.com', avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=120&q=80', product: 'TerraGrip Trail Boots', category: 'Footwear', day: 'Tue', amount: 11400, items: 64, status: 'Completed', date: '2026-12-08', payment: 'Amex •• 3001' },
      { id: 'ORD-9407', customer: 'Maya Patel', email: 'maya.patel@example.com', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=120&q=80', product: 'PureWhey Isolate Vanilla', category: 'Nutrition', day: 'Sun', amount: 7600, items: 120, status: 'Completed', date: '2026-12-07', payment: 'Visa •• 7742' },
      { id: 'ORD-9408', customer: 'Noah Brooks', email: 'noah.b@example.com', avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=120&q=80', product: 'AeroTech Running Jacket', category: 'Apparel', day: 'Thu', amount: 4750, items: 38, status: 'Failed', date: '2026-12-07', payment: 'Mastercard •• 2290' },
      { id: 'ORD-9409', customer: 'Hana Watanabe', email: 'hana.w@example.com', avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=120&q=80', product: 'Pulse GPS Sport Watch', category: 'Accessories', day: 'Wed', amount: 6900, items: 29, status: 'Completed', date: '2026-12-06', payment: 'Apple Pay' },
      { id: 'ORD-9410', customer: 'Lucas Silva', email: 'lucas.s@example.com', avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=120&q=80', product: 'Summit Carbon Trek Poles', category: 'Gear', day: 'Mon', amount: 6800, items: 55, status: 'Refund', date: '2026-12-06', payment: 'Visa •• 5510' },
      { id: 'ORD-9411', customer: 'Amira Al-Mansoor', email: 'amira@example.com', avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=120&q=80', product: 'Velocity Carbon Runner', category: 'Footwear', day: 'Tue', amount: 3700, items: 22, status: 'Failed', date: '2026-12-05', payment: 'Mastercard •• 1904' },
      { id: 'ORD-9412', customer: 'Oliver Grant', email: 'oliver.g@example.com', avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=120&q=80', product: 'FeatherLite Windbreaker', category: 'Apparel', day: 'Sat', amount: 4600, items: 44, status: 'Processing', date: '2026-12-05', payment: 'Visa •• 6412' },
      { id: 'ORD-9413', customer: 'Chloe Bennett', email: 'chloe.b@example.com', avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=120&q=80', product: 'Endura Electrolyte Pack', category: 'Nutrition', day: 'Fri', amount: 4400, items: 112, status: 'Completed', date: '2026-12-04', payment: 'Apple Pay' },
      { id: 'ORD-9414', customer: 'Mateo Morales', email: 'mateo.m@example.com', avatar: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=120&q=80', product: 'Apex 32L Trail Pack', category: 'Gear', day: 'Sun', amount: 5100, items: 36, status: 'Refund', date: '2026-12-04', payment: 'Stripe Link' }
    ],
    products: [
      { id: 'PRD-101', sku: 'HR-APP-001', name: 'AeroTech Running Jacket', category: 'Apparel', price: 148.00, stock: 64, sales: 412, rating: 4.9, image: 'https://images.unsplash.com/photo-1556906781-9a412961c28c?auto=format&fit=crop&w=160&q=80' },
      { id: 'PRD-102', sku: 'HR-FTW-014', name: 'Velocity Carbon Runner', category: 'Footwear', price: 189.00, stock: 0, sales: 528, rating: 4.9, image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=160&q=80' },
      { id: 'PRD-103', sku: 'HR-GER-029', name: 'Apex 32L Trail Pack', category: 'Gear', price: 165.00, stock: 8, sales: 289, rating: 4.8, image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=160&q=80' },
      { id: 'PRD-104', sku: 'HR-ACC-007', name: 'Pulse GPS Sport Watch', category: 'Accessories', price: 249.00, stock: 19, sales: 194, rating: 4.7, image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=160&q=80' },
      { id: 'PRD-105', sku: 'HR-APP-019', name: 'Kinetic Compression Set', category: 'Apparel', price: 118.00, stock: 5, sales: 367, rating: 4.8, image: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=160&q=80' },
      { id: 'PRD-106', sku: 'HR-FTW-022', name: 'TerraGrip Trail Boots', category: 'Footwear', price: 215.00, stock: 0, sales: 246, rating: 4.6, image: 'https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?auto=format&fit=crop&w=160&q=80' },
      { id: 'PRD-107', sku: 'HR-NUT-003', name: 'PureWhey Isolate Vanilla', category: 'Nutrition', price: 62.00, stock: 94, sales: 491, rating: 4.8, image: 'https://images.unsplash.com/photo-1593095948071-474c5cc2989d?auto=format&fit=crop&w=160&q=80' },
      { id: 'PRD-108', sku: 'HR-ACC-015', name: 'HydroPulse Smart Bottle', category: 'Accessories', price: 54.00, stock: 11, sales: 615, rating: 4.9, image: 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=160&q=80' },
      { id: 'PRD-109', sku: 'HR-GER-041', name: 'Summit Carbon Trek Poles', category: 'Gear', price: 129.00, stock: 0, sales: 173, rating: 4.7, image: 'https://images.unsplash.com/photo-1551632811-561732d1e306?auto=format&fit=crop&w=160&q=80' },
      { id: 'PRD-110', sku: 'HR-APP-033', name: 'FeatherLite Windbreaker', category: 'Apparel', price: 134.00, stock: 42, sales: 218, rating: 4.7, image: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=160&q=80' },
      { id: 'PRD-111', sku: 'HR-NUT-012', name: 'Endura Electrolyte Pack', category: 'Nutrition', price: 38.00, stock: 9, sales: 542, rating: 4.8, image: 'https://images.unsplash.com/photo-1579722821273-0f6c7d44362f?auto=format&fit=crop&w=160&q=80' }
    ],
    customers: [
      { id: 'CUS-301', name: 'Elena Vance', email: 'elena.v@example.com', location: 'San Francisco, US', ordersCount: 18, spent: 3420.50, tier: 'VIP', joined: '2025-03-14', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=120&q=80' },
      { id: 'CUS-302', name: 'Marcus Thorne', email: 'm.thorne@example.com', location: 'Austin, US', ordersCount: 14, spent: 2890.00, tier: 'VIP', joined: '2025-05-02', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=120&q=80' },
      { id: 'CUS-303', name: 'Clara Chen', email: 'clara.chen@example.com', location: 'Singapore, SG', ordersCount: 9, spent: 1640.25, tier: 'Returning', joined: '2025-08-19', avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=120&q=80' },
      { id: 'CUS-304', name: 'Liam O’Connor', email: 'liam.oc@example.com', location: 'Dublin, IE', ordersCount: 11, spent: 1980.00, tier: 'Returning', joined: '2025-07-11', avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=120&q=80' },
      { id: 'CUS-305', name: 'Sofia Rossi', email: 'sofia.r@example.com', location: 'Milan, IT', ordersCount: 22, spent: 4125.80, tier: 'VIP', joined: '2024-11-28', avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=120&q=80' },
      { id: 'CUS-306', name: 'Daniel Kim', email: 'dkim@example.com', location: 'Seoul, KR', ordersCount: 6, spent: 980.40, tier: 'Returning', joined: '2026-01-15', avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=120&q=80' },
      { id: 'CUS-307', name: 'Maya Patel', email: 'maya.patel@example.com', location: 'Toronto, CA', ordersCount: 2, spent: 284.00, tier: 'New', joined: '2026-11-20', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=120&q=80' },
      { id: 'CUS-308', name: 'Hana Watanabe', email: 'hana.w@example.com', location: 'Tokyo, JP', ordersCount: 15, spent: 3110.00, tier: 'VIP', joined: '2025-04-07', avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=120&q=80' },
      { id: 'CUS-309', name: 'Oliver Grant', email: 'oliver.g@example.com', location: 'London, UK', ordersCount: 3, spent: 468.90, tier: 'New', joined: '2026-11-04', avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=120&q=80' }
    ],
    campaigns: [
      { id: 'CMP-01', channel: 'Instagram Reels', campaign: 'Winter Aero Launch', visits: 34200, conversions: 1290, revenue: 48600, roas: 4.8, status: 'Active' },
      { id: 'CMP-02', channel: 'Google Search', campaign: 'Brand & Carbon Runner', visits: 26800, conversions: 1015, revenue: 39400, roas: 5.4, status: 'Active' },
      { id: 'CMP-03', channel: 'Email Klaviyo', campaign: 'VIP Early Access Drop', visits: 14100, conversions: 642, revenue: 24900, roas: 8.2, status: 'Active' },
      { id: 'CMP-04', channel: 'TikTok Creators', campaign: 'Trail Pack Challenge', visits: 19400, conversions: 412, revenue: 15500, roas: 3.1, status: 'Paused' },
      { id: 'CMP-05', channel: 'Affiliate Partners', campaign: 'Run Club Ambassadors', visits: 8900, conversions: 318, revenue: 12400, roas: 6.0, status: 'Active' }
    ],
    pendingReviews: [
      { id: 'REV-1', author: 'Elena Vance', product: 'AeroTech Running Jacket', rating: 5, text: 'Ultralight fabric and zero wind drag on morning runs.', date: '2h ago' },
      { id: 'REV-2', author: 'Marcus Thorne', product: 'Velocity Carbon Runner', rating: 5, text: 'Shaved 45 seconds off my 10K PB immediately.', date: '5h ago' },
      { id: 'REV-3', author: 'Maya Patel', product: 'PureWhey Isolate Vanilla', rating: 4, text: 'Mixes smoothly, subtle natural sweetness.', date: '1d ago' },
      { id: 'REV-4', author: 'Daniel Kim', product: 'Apex 32L Trail Pack', rating: 5, text: 'Waterproof seams held up in heavy rain.', date: '1d ago' }
    ],
    notifications: [
      { id: 'N1', title: 'High-value order received', desc: 'Elena Vance placed ORD-9401 ($18,450)', time: '12m ago', read: false, type: 'indigo' },
      { id: 'N2', title: 'Velocity Carbon Runner out of stock', desc: 'Bestseller inventory reached 0 units', time: '48m ago', read: false, type: 'rose' },
      { id: 'N3', title: 'Weekly revenue goal crossed', desc: 'Thursday peaked at $23.2k (+16% vs goal)', time: '3h ago', read: false, type: 'emerald' },
      { id: 'N4', title: '4 customer reviews pending', desc: 'Awaiting moderation before publishing', time: '5h ago', read: false, type: 'amber' },
      { id: 'N5', title: 'Monthly payout settled', desc: '$42,190 transferred to Heroes Treasury', time: 'Yesterday', read: true, type: 'indigo' }
    ]
  };
}
