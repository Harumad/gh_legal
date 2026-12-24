/* Order helpers shared by the Orders page and the Analytics page.
   Orders from the fullapp carry an `items` list; orders typed in by hand
   carry a single product. Both are normalised to a list of lines so the
   table, the details modal and every total agree on one shape. */

export const asItems = (order) => {
  if (Array.isArray(order?.items) && order.items.length > 0) {
    return order.items.map((item) => ({
      name: item.name || item.productName || "Item",
      quantity: Number(item.quantity ?? item.qty ?? 1) || 1,
      price: Number(item.price ?? item.unitPrice ?? 0) || 0,
      size: item.size || item.variantSize || null,
      color: item.color || item.variantColor || null,
    }));
  }
  return [
    {
      name: order?.productName || order?.product || "—",
      quantity: Number(order?.quantity) || 1,
      price: Number(order?.price) || 0,
      size: order?.size || null,
      color: order?.color || null,
    },
  ];
};

export const orderTotal = (order) => {
  if (order?.total !== null && order?.total !== undefined && order?.total !== "") {
    return Number(order.total) || 0;
  }
  const shipping = order?.deliveryFee ?? order?.shippingFee ?? 0;
  return (
    asItems(order).reduce((sum, item) => sum + item.price * item.quantity, 0) +
    (Number(shipping) || 0)
  );
};

/* =========================================================
   DEMO DATA
   Fixed demo orders keep the showcase workspace useful for previews.
   Live seller orders come from the backend orders endpoint.
========================================================= */

export function seedOrders() {
  return [
    {
      id: "so-1",
      orderNumber: "SO-1791967303136",
      customerName: "AI Test",
      isTest: true,
      items: [{ name: "Raw Shea Butter 1kg", quantity: 1, price: 125 }],
      status: "Shipped",
      paymentStatus: "Paid",
      riderName: "james Man",
      riderPhone: "02300000000",
      riderPlate: "GA12345R",
      source: "agent",
      date: "2026-10-14T08:41:00Z",
    },
    {
      id: "so-2",
      orderNumber: "SO-1791884021551",
      customerName: "Ama Mensah",
      items: [{ name: "Ankara Dress", quantity: 1, price: 350 }],
      status: "Delivered",
      paymentStatus: "Paid",
      riderName: "Kofi Mensah",
      riderPhone: "0244123456",
      riderPlate: "GR-1234-22",
      source: "whatsapp",
      date: "2026-10-13T15:12:00Z",
    },
    {
      id: "so-3",
      orderNumber: "SO-1791801234007",
      customerName: "Kwame Boateng",
      items: [
        { name: "Kente Shirt", quantity: 1, price: 480 },
        { name: "Leather Belt", quantity: 2, price: 90 },
      ],
      status: "Processing",
      paymentStatus: "Unpaid",
      riderName: "Fatima Alhassan",
      riderPhone: "0201987654",
      riderPlate: "AS-5521-23",
      source: "instagram",
      date: "2026-10-12T11:03:00Z",
    },
    {
      id: "so-4",
      orderNumber: "SO-1791719928830",
      customerName: "Akosua Danso",
      items: [{ name: "Beaded Sandals", quantity: 1, price: 220 }],
      status: "Pending",
      paymentStatus: "Unpaid",
      source: "facebook",
      date: "2026-10-12T09:47:00Z",
    },
    {
      id: "so-5",
      orderNumber: "SO-1791602217994",
      customerName: "Yaw Owusu",
      items: [{ name: "Handwoven Leather Bag", quantity: 1, price: 640 }],
      status: "Completed",
      paymentStatus: "Paid",
      riderName: "Kofi Mensah",
      riderPhone: "0244123456",
      riderPlate: "GR-1234-22",
      source: "whatsapp",
      date: "2026-10-11T17:30:00Z",
    },
    {
      id: "so-6",
      orderNumber: "SO-1791518802441",
      customerName: "Efua Adjei",
      items: [{ name: "Gele Headwrap", quantity: 2, price: 75 }],
      status: "Cancelled",
      paymentStatus: "Refunded",
      source: "manual",
      date: "2026-10-10T14:05:00Z",
    },
    {
      id: "so-7",
      orderNumber: "SO-1791440077120",
      customerName: "Nana Adjoa",
      items: [{ name: "Kente Cloth (6 yards)", quantity: 1, price: 890 }],
      status: "Shipped",
      paymentStatus: "Paid",
      riderName: "Kwabena Owusu",
      riderPhone: "0555112233",
      riderPlate: "",
      source: "website",
      date: "2026-10-09T10:22:00Z",
    },
    {
      id: "so-8",
      orderNumber: "SO-1791366011223",
      customerName: "Kojo Antwi",
      items: [{ name: "Men's Leather Slides", quantity: 1, price: 180 }],
      status: "Delivered",
      paymentStatus: "Paid",
      riderName: "Fatima Alhassan",
      riderPhone: "0201987654",
      riderPlate: "AS-5521-23",
      source: "whatsapp",
      date: "2026-10-08T16:40:00Z",
    },
    {
      id: "so-9",
      orderNumber: "SO-1791280445512",
      customerName: "Abena Sarpong",
      items: [{ name: "Ankara Peplum Top", quantity: 1, price: 260 }],
      status: "Pending",
      paymentStatus: "Failed",
      source: "instagram",
      date: "2026-10-07T12:15:00Z",
    },
    {
      id: "so-10",
      orderNumber: "SO-1791193988704",
      customerName: "Kofi Asante",
      items: [
        { name: "Wooden Earrings", quantity: 3, price: 45 },
        { name: "Beaded Bracelet", quantity: 2, price: 60 },
      ],
      status: "Processing",
      paymentStatus: "Paid",
      riderName: "Kwabena Owusu",
      riderPhone: "0555112233",
      riderPlate: "",
      source: "facebook",
      date: "2026-10-06T08:58:00Z",
    },
    {
      id: "so-11",
      orderNumber: "SO-1791102355091",
      customerName: "Adwoa Nyarko",
      items: [{ name: "Lace Fabric (5 yards)", quantity: 1, price: 720 }],
      status: "Completed",
      paymentStatus: "Paid",
      riderName: "Kofi Mensah",
      riderPhone: "0244123456",
      riderPlate: "GR-1234-22",
      source: "whatsapp",
      date: "2026-10-05T15:33:00Z",
    },
    {
      id: "so-12",
      orderNumber: "SO-1791017701266",
      customerName: "Esi Mensah",
      items: [{ name: "Raffia Tote Bag", quantity: 1, price: 210 }],
      status: "Pending",
      paymentStatus: "Unpaid",
      source: "website",
      date: "2026-10-04T09:19:00Z",
    },
  ];
}
