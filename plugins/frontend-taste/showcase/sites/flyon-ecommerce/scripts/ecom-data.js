window.ECOM_DATA = (() => {
  const ICONS = {
    home: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    bag: '<path d="M16 10a4 4 0 0 1-8 0M3.103 6.034h17.794"/><path d="M3.4 5.467a2 2 0 0 0-.4 1.2V20a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6.667a2 2 0 0 0-.4-1.2l-2-2.667A2 2 0 0 0 17 2H7a2 2 0 0 0-1.6.8z"/>',
    box: '<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5M12 22V12"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    dollar: '<path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76"/><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8m4 2V6"/>',
    trendUp: '<path d="M7 7h10v10M7 17 17 7"/>',
    trendDown: '<path d="m7 7 10 10m0-10v10H7"/>',
    plus: '<path d="M5 12h14m-7-7v14"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    download: '<path d="M12 15V3m9 12v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
    moon: '<path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    menu: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/>',
    layers: '<path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z"/><path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12"/><path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17"/>',
    arrowLeft: '<path d="m12 19-7-7 7-7m7 7H5"/>',
    card: '<rect width="20" height="14" x="2" y="5" rx="2"/><path d="M2 10h20M6 14h2"/>',
    truck: '<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2m10 0H9m10 0h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>'
  };

  const ico = (name) =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ICONS.home}</svg>`;

  const PROD_IMG = "assets/img/dashboard-ecommerce/ecommerce-products/";
  const CDN_IMG = "assets/img/cdn/";

  const PERIOD_STATS = {
    "7D": {
      revenue: 24860, revDelta: "+11.2%", orders: 184, ordDelta: "+9.4%", aov: 135, aovDelta: "+2.1%", conv: "3.9%", convDelta: "+0.4%",
      labels: ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"],
      revSeries: [2.8, 3.1, 3.6, 3.3, 4.1, 3.8, 4.2],
      ordSeries: [21, 24, 29, 25, 31, 26, 28]
    },
    "30D": {
      revenue: 98420, revDelta: "+16.8%", orders: 742, ordDelta: "+12.5%", aov: 133, aovDelta: "+3.8%", conv: "4.2%", convDelta: "+0.6%",
      labels: ["Nov 14", "Nov 19", "Nov 24", "Nov 29", "Dec 4", "Dec 9", "Dec 12"],
      revSeries: [11.2, 12.6, 13.4, 15.8, 14.1, 15.2, 16.1],
      ordSeries: [84, 96, 102, 121, 106, 114, 119]
    },
    "90D": {
      revenue: 284600, revDelta: "+22.4%", orders: 2140, ordDelta: "+18.1%", aov: 133, aovDelta: "+4.2%", conv: "4.1%", convDelta: "+0.5%",
      labels: ["Sep 18", "Oct 2", "Oct 16", "Oct 30", "Nov 13", "Nov 27", "Dec 12"],
      revSeries: [32.0, 35.4, 38.2, 41.6, 43.1, 45.8, 48.5],
      ordSeries: [248, 264, 288, 312, 326, 344, 358]
    }
  };

  const INITIAL_PRODUCTS = [
    { id: 1, sku: "SKU-19472", name: "iPhone 14 Pro", cat: "Electronics", price: 999, stock: 64, sold: 142, img: PROD_IMG + "product-1.png" },
    { id: 7, sku: "SKU-92885", name: "MacBook Pro 16", cat: "Electronics", price: 2649, stock: 18, sold: 54, img: PROD_IMG + "product-7.png" },
    { id: 5, sku: "SKU-46658", name: "Apple Watch Series 7", cat: "Wearables", price: 799, stock: 41, sold: 98, img: PROD_IMG + "product-5.png" },
    { id: 12, sku: "SKU-59551", name: "PlayStation 5 Console", cat: "Gaming", price: 499, stock: 9, sold: 116, img: PROD_IMG + "product-12.png" },
    { id: 8, sku: "SKU-75257", name: "Samsung Galaxy S22 Ultra", cat: "Electronics", price: 899, stock: 27, sold: 76, img: PROD_IMG + "product-8.png" },
    { id: 9, sku: "SKU-31063", name: "Air Jordan High Retro", cat: "Footwear", price: 125, stock: 86, sold: 214, img: PROD_IMG + "product-9.png" },
    { id: 6, sku: "SKU-57640", name: "Meta Quest 2 VR", cat: "Gaming", price: 299, stock: 34, sold: 89, img: PROD_IMG + "product-6.png" },
    { id: 11, sku: "SKU-52575", name: "Nintendo Switch OLED", cat: "Gaming", price: 297, stock: 0, sold: 132, img: PROD_IMG + "product-11.png" },
    { id: 15, sku: "SKU-35946", name: "Apple iPad 10.9", cat: "Electronics", price: 449, stock: 52, sold: 91, img: PROD_IMG + "product-15.png" },
    { id: 16, sku: "SKU-41867", name: "BANGE Anti-Theft Pack", cat: "Accessories", price: 80, stock: 114, sold: 188, img: PROD_IMG + "product-16.png" },
    { id: 2, sku: "SKU-72836", name: "Echo Dot (4th Gen)", cat: "Electronics", price: 49, stock: 148, sold: 265, img: PROD_IMG + "product-2.png" },
    { id: 4, sku: "SKU-49402", name: "INZCOU Running Shoes", cat: "Footwear", price: 68, stock: 12, sold: 163, img: PROD_IMG + "product-4.png" }
  ];

  const INITIAL_ORDERS = [
    { id: "ORD-8421", customer: "Noor Al-Mansoor", email: "noor@baghdad-tech.iq", avatar: CDN_IMG + "avatar-1.png", item: "MacBook Pro 16", itemImg: PROD_IMG + "product-7.png", qty: 1, total: 2649, status: "Packing", payment: "Visa · 4399", payImg: CDN_IMG + "visa.png", date: "Dec 12, 18:14" },
    { id: "ORD-8420", customer: "Daniel Mercer", email: "d.mercer@northwind.co", avatar: CDN_IMG + "avatar-2.png", item: "iPhone 14 Pro", itemImg: PROD_IMG + "product-1.png", qty: 2, total: 1998, status: "Shipped", payment: "Mastercard · 9860", payImg: CDN_IMG + "master-card.png", date: "Dec 12, 16:40" },
    { id: "ORD-8419", customer: "Hana Takahashi", email: "hana@koto-studio.jp", avatar: CDN_IMG + "avatar-3.png", item: "PlayStation 5 Console", itemImg: PROD_IMG + "product-12.png", qty: 1, total: 499, status: "Delivered", payment: "Amex · 4300", payImg: CDN_IMG + "american-express.png", date: "Dec 12, 13:22" },
    { id: "ORD-8418", customer: "Tariq Al-Jubouri", email: "tariq@basra-supply.iq", avatar: CDN_IMG + "avatar-4.png", item: "Apple Watch Series 7", itemImg: PROD_IMG + "product-5.png", qty: 1, total: 799, status: "Packing", payment: "Visa · 5545", payImg: CDN_IMG + "visa.png", date: "Dec 11, 21:05" },
    { id: "ORD-8417", customer: "Clara Lindholm", email: "clara@fjordcraft.se", avatar: CDN_IMG + "avatar-5.png", item: "Air Jordan High Retro", itemImg: PROD_IMG + "product-9.png", qty: 2, total: 250, status: "Delivered", payment: "Mastercard · 8812", payImg: CDN_IMG + "master-card.png", date: "Dec 11, 15:48" },
    { id: "ORD-8416", customer: "Omar Al-Hashimi", email: "omar@tigris-retail.iq", avatar: CDN_IMG + "avatar-6.png", item: "Samsung Galaxy S22 Ultra", itemImg: PROD_IMG + "product-8.png", qty: 1, total: 899, status: "Shipped", payment: "Visa · 4399", payImg: CDN_IMG + "visa.png", date: "Dec 11, 11:19" },
    { id: "ORD-8415", customer: "Sofia Benitez", email: "sofia@atelier-sol.es", avatar: CDN_IMG + "avatar-7.png", item: "Meta Quest 2 VR", itemImg: PROD_IMG + "product-6.png", qty: 1, total: 299, status: "Refunded", payment: "Amex · 1204", payImg: CDN_IMG + "american-express.png", date: "Dec 10, 19:33" }
  ];

  const PAYOUTS = [
    { id: "PAY-309", method: "Visa Merchant Settlement", card: "Ending 4399", img: CDN_IMG + "visa.png", date: "Dec 12, 2026", amount: 18420, status: "Settled" },
    { id: "PAY-308", method: "Mastercard Clearing Batch", card: "Ending 9860", img: CDN_IMG + "master-card.png", date: "Dec 11, 2026", amount: 14190, status: "Settled" },
    { id: "PAY-307", method: "Amex Direct Payout", card: "Ending 4300", img: CDN_IMG + "american-express.png", date: "Dec 12, 2026", amount: 6840, status: "Pending" }
  ];

  const fmtUsd = (n) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);

  const exportCsv = (name, rows) => {
    const csv = rows.map((r) => r.map((c) => `"${String(c).replaceAll('"', '""')}"`).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  };

  return { ico, PROD_IMG, PERIOD_STATS, INITIAL_PRODUCTS, INITIAL_ORDERS, PAYOUTS, fmtUsd, exportCsv };
})();
