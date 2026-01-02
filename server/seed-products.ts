// Script para criar produtos no Stripe
// Execute com: npx tsx server/seed-products.ts
import { getUncachableStripeClient } from './stripeClient';

async function createProducts() {
  const stripe = await getUncachableStripeClient();

  console.log('Criando produtos no Stripe...');

  // Verificar se o produto já existe
  const existingProducts = await stripe.products.search({ 
    query: "name:'Hub Pedidos - Plano Empresarial'" 
  });

  if (existingProducts.data.length > 0) {
    console.log('Produto já existe:', existingProducts.data[0].id);
    return;
  }

  // Criar produto: Plano Empresarial para Compradores
  const product = await stripe.products.create({
    name: 'Hub Pedidos - Plano Empresarial',
    description: 'Gestão completa de compras e cotações para sua empresa. Inclui RFQs ilimitados, comparativo inteligente de preços, geração de POs profissionais e suporte prioritário.',
    metadata: {
      type: 'subscription',
      target: 'buyer', // Apenas compradores pagam
      features: 'rfqs_ilimitados,comparativo_precos,pos_profissionais,suporte_prioritario',
    },
  });

  console.log('Produto criado:', product.id);

  // Criar preço mensal: R$ 199,90
  const monthlyPrice = await stripe.prices.create({
    product: product.id,
    unit_amount: 19990, // R$ 199,90 em centavos
    currency: 'brl',
    recurring: { interval: 'month' },
    metadata: {
      plan: 'empresarial',
      billing_cycle: 'monthly',
    },
  });

  console.log('Preço mensal criado:', monthlyPrice.id, '- R$ 199,90/mês');

  // Criar preço anual com desconto: R$ 1.999,00 (economiza 2 meses)
  const yearlyPrice = await stripe.prices.create({
    product: product.id,
    unit_amount: 199900, // R$ 1.999,00 em centavos
    currency: 'brl',
    recurring: { interval: 'year' },
    metadata: {
      plan: 'empresarial',
      billing_cycle: 'yearly',
      discount: '2_meses_gratis',
    },
  });

  console.log('Preço anual criado:', yearlyPrice.id, '- R$ 1.999,00/ano (economiza 2 meses)');

  console.log('\n✅ Produtos criados com sucesso!');
  console.log('\nResumo:');
  console.log(`  Produto: ${product.id}`);
  console.log(`  Preço Mensal: ${monthlyPrice.id} - R$ 199,90/mês`);
  console.log(`  Preço Anual: ${yearlyPrice.id} - R$ 1.999,00/ano`);
}

createProducts()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('Erro ao criar produtos:', error);
    process.exit(1);
  });
