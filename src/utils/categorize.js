const EXPENSE_RULES = [
  [/arriend|arriendo/i, 'Arriendo'],
  [/super|jumbo|lider|unimarc|santa isabel|tottus|mercado/i, 'Alimentación'],
  [/uber|cabify|didi|copec|shell|petrobras|bencina|metro|transantiago|\bbip\b|estacionamiento/i, 'Transporte'],
  [/netflix|spotify|disney|hbo|amazon prime|youtube premium|paramount/i, 'Suscripciones'],
  [/farmacia|cruz verde|salcobrand|clinica|hospital|isapre|dr\.|doctor/i, 'Salud'],
  [/zara|falabella|ripley|h&m|paris|forever 21/i, 'Ropa'],
  [/cine|steam|playstation|xbox|nintendo|entrada/i, 'Entretenimiento'],
  [/duoc|universidad|colegio|instituto|matricula/i, 'Educación'],
];

const INCOME_RULES = [
  [/sueldo|renta|nomina|remuneraci[oó]n/i, 'Sueldo'],
  [/bono/i, 'Bono'],
  [/honorario|freelance|boleta/i, 'Freelance'],
  [/dividendo|inversi[oó]n|interes/i, 'Inversión'],
];

export function guessCategory(description, type) {
  const rules = type === 'income' ? INCOME_RULES : EXPENSE_RULES;
  for (const [pattern, category] of rules) {
    if (pattern.test(description)) return category;
  }
  return type === 'income' ? 'Otro ingreso' : 'Otro';
}
