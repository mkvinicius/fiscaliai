import { db } from "../server/db";
import { users, orgs, userRoles, products, rfqs, rfqItems, rfqInvites, quotes, quoteItems } from "../shared/schema";
import bcrypt from "bcrypt";

async function seed() {
  console.log("Iniciando seed de dados de teste...");

  const buyerPassword = await bcrypt.hash("buyer123", 10);
  const supplierPassword = await bcrypt.hash("supplier123", 10);

  const [buyerOrg] = await db.insert(orgs).values({
    name: "Distribuidora ABC Ltda",
    cnpj: "12.345.678/0001-90",
    type: "buyer",
  }).returning();
  console.log("Buyer org criado:", buyerOrg.name);

  const [supplierOrg1] = await db.insert(orgs).values({
    name: "Fornecedor Alpha S.A.",
    cnpj: "98.765.432/0001-10",
    type: "supplier",
  }).returning();
  console.log("Supplier org 1 criado:", supplierOrg1.name);

  const [supplierOrg2] = await db.insert(orgs).values({
    name: "Indústria Beta ME",
    cnpj: "55.444.333/0001-22",
    type: "supplier",
  }).returning();
  console.log("Supplier org 2 criado:", supplierOrg2.name);

  const [buyerUser] = await db.insert(users).values({
    email: "comprador@teste.com",
    password: buyerPassword,
    name: "João Comprador",
    currentOrgId: buyerOrg.id,
  }).returning();
  console.log("Buyer user criado:", buyerUser.email);

  const [supplierUser1] = await db.insert(users).values({
    email: "vendedor1@teste.com",
    password: supplierPassword,
    name: "Maria Vendedora",
    currentOrgId: supplierOrg1.id,
  }).returning();
  console.log("Supplier user 1 criado:", supplierUser1.email);

  const [supplierUser2] = await db.insert(users).values({
    email: "vendedor2@teste.com",
    password: supplierPassword,
    name: "Carlos Fornecedor",
    currentOrgId: supplierOrg2.id,
  }).returning();
  console.log("Supplier user 2 criado:", supplierUser2.email);

  await db.insert(userRoles).values([
    { userId: buyerUser.id, orgId: buyerOrg.id, role: "buyer_owner" },
    { userId: supplierUser1.id, orgId: supplierOrg1.id, role: "supplier_owner" },
    { userId: supplierUser2.id, orgId: supplierOrg2.id, role: "supplier_owner" },
  ]);
  console.log("User roles criados");

  const productData = [
    { name: "Açúcar Cristal 5kg", sku: "ACU-001", unit: "un", minQty: 10 },
    { name: "Arroz Tipo 1 5kg", sku: "ARR-001", unit: "un", minQty: 20 },
    { name: "Feijão Carioca 1kg", sku: "FEI-001", unit: "un", minQty: 50 },
    { name: "Óleo de Soja 900ml", sku: "OLE-001", unit: "un", minQty: 30 },
    { name: "Farinha de Trigo 1kg", sku: "FAR-001", unit: "un", minQty: 40 },
    { name: "Café Torrado 500g", sku: "CAF-001", unit: "un", minQty: 25 },
    { name: "Leite UHT 1L", sku: "LEI-001", unit: "un", minQty: 100 },
    { name: "Papel Toalha Pacote", sku: "PAP-001", unit: "pct", minQty: 15 },
  ];

  const createdProducts: any[] = [];
  for (const p of productData) {
    const [product] = await db.insert(products).values({
      orgId: buyerOrg.id,
      name: p.name,
      sku: p.sku,
      unit: p.unit,
      minQty: p.minQty,
      currentQty: Math.floor(Math.random() * p.minQty * 2),
    }).returning();
    createdProducts.push(product);
  }
  console.log(`${createdProducts.length} produtos criados`);

  const dueDate = new Date();
  dueDate.setDate(dueDate.getDate() + 7);
  
  const [rfq] = await db.insert(rfqs).values({
    orgId: buyerOrg.id,
    title: "Reposição Mensal - Janeiro",
    dueDate: dueDate,
    status: "open",
  }).returning();
  console.log("RFQ criada:", rfq.title);

  const rfqItemsData = [
    { productId: createdProducts[0].id, quantity: 50, unit: "un" },
    { productId: createdProducts[1].id, quantity: 30, unit: "un" },
    { productId: createdProducts[2].id, quantity: 100, unit: "un" },
    { productId: createdProducts[3].id, quantity: 40, unit: "un" },
  ];

  const createdRfqItems: any[] = [];
  for (const item of rfqItemsData) {
    const [rfqItem] = await db.insert(rfqItems).values({
      rfqId: rfq.id,
      productId: item.productId,
      quantity: item.quantity,
      unit: item.unit,
    }).returning();
    createdRfqItems.push(rfqItem);
  }
  console.log(`${createdRfqItems.length} itens de RFQ criados`);

  await db.insert(rfqInvites).values([
    { rfqId: rfq.id, supplierOrgId: supplierOrg1.id, status: "quoted" },
    { rfqId: rfq.id, supplierOrgId: supplierOrg2.id, status: "quoted" },
  ]);
  console.log("Convites criados para ambos fornecedores");

  const [quote1] = await db.insert(quotes).values({
    rfqId: rfq.id,
    supplierOrgId: supplierOrg1.id,
    totalAmount: "520.00",
    status: "submitted",
    submittedAt: new Date(),
    paymentTerms: "28 dias",
    freightCost: "0.00",
  }).returning();

  await db.insert(quoteItems).values([
    { quoteId: quote1.id, rfqItemId: createdRfqItems[0].id, price: "4.50" },
    { quoteId: quote1.id, rfqItemId: createdRfqItems[1].id, price: "5.20" },
    { quoteId: quote1.id, rfqItemId: createdRfqItems[2].id, price: "2.80" },
    { quoteId: quote1.id, rfqItemId: createdRfqItems[3].id, price: "7.90" },
  ]);
  console.log("Cotação do Fornecedor Alpha criada (total: R$ 520,00)");

  const [quote2] = await db.insert(quotes).values({
    rfqId: rfq.id,
    supplierOrgId: supplierOrg2.id,
    totalAmount: "485.00",
    status: "submitted",
    submittedAt: new Date(),
    paymentTerms: "14 dias",
    freightCost: "25.00",
  }).returning();

  await db.insert(quoteItems).values([
    { quoteId: quote2.id, rfqItemId: createdRfqItems[0].id, price: "4.20" },
    { quoteId: quote2.id, rfqItemId: createdRfqItems[1].id, price: "4.80" },
    { quoteId: quote2.id, rfqItemId: createdRfqItems[2].id, price: "2.60" },
    { quoteId: quote2.id, rfqItemId: createdRfqItems[3].id, price: "7.50" },
  ]);
  console.log("Cotação da Indústria Beta criada (total: R$ 485,00)");

  console.log("\n=== SEED COMPLETO ===");
  console.log("Credenciais de teste:");
  console.log("  Comprador: comprador@teste.com / buyer123");
  console.log("  Fornecedor 1: vendedor1@teste.com / supplier123");
  console.log("  Fornecedor 2: vendedor2@teste.com / supplier123");
  console.log("\nRFQ com 2 cotações disponível para análise comparativa!");
  
  process.exit(0);
}

seed().catch((err) => {
  console.error("Erro no seed:", err);
  process.exit(1);
});
