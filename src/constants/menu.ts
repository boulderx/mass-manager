export type Category = 'Getränke' | 'Essen' | 'Andere';

export type MenuItem = {
  name: string;
  price: number;
  cat: Category;
};

export const DRINKS: MenuItem[] = [
  { name: 'Maß Hell', price: 14.8, cat: 'Getränke' },
  { name: 'Maß Radler', price: 14.8, cat: 'Getränke' },
  { name: 'Maß Dunkel', price: 14.8, cat: 'Getränke' },
  { name: 'Maß Weißbier', price: 14.8, cat: 'Getränke' },
  { name: 'Halbe Hell', price: 7.6, cat: 'Getränke' },
  { name: "Russ'n", price: 7.6, cat: 'Getränke' },
  { name: 'Alkfrei', price: 7.6, cat: 'Getränke' },
  { name: 'Spezi', price: 5.4, cat: 'Getränke' },
  { name: 'Apfelschorle', price: 5.4, cat: 'Getränke' },
  { name: 'Wasser', price: 4.8, cat: 'Getränke' },
  { name: 'Almdudler', price: 5.4, cat: 'Getränke' },
  { name: 'Cola', price: 5.4, cat: 'Getränke' },
];

export const FOOD: MenuItem[] = [
  { name: 'Brezn', price: 5.0, cat: 'Essen' },
  { name: 'Hendl ½', price: 15.5, cat: 'Essen' },
  { name: 'Schweinshaxn', price: 21.0, cat: 'Essen' },
  { name: 'Schweinsbraten', price: 18.5, cat: 'Essen' },
  { name: 'Käsespätzle', price: 14.5, cat: 'Essen' },
  { name: 'Obatzda', price: 9.8, cat: 'Essen' },
  { name: 'Weißwurst Paar', price: 9.5, cat: 'Essen' },
  { name: 'Steckerlfisch', price: 17.5, cat: 'Essen' },
  { name: 'Bratwurst', price: 8.8, cat: 'Essen' },
  { name: 'Sauerkraut', price: 4.5, cat: 'Essen' },
  { name: 'Kartoffelsalat', price: 5.8, cat: 'Essen' },
  { name: 'Pommes', price: 5.5, cat: 'Essen' },
  { name: 'Leberkäs', price: 9.8, cat: 'Essen' },
  { name: 'Currywurst', price: 9.5, cat: 'Essen' },
  { name: 'Schnitzel Wiener', price: 19.5, cat: 'Essen' },
  { name: 'Knödel', price: 4.8, cat: 'Essen' },
  { name: 'Apfelstrudel', price: 7.5, cat: 'Essen' },
  { name: 'Kaiserschmarrn', price: 9.5, cat: 'Essen' },
  { name: 'Rinderbraten', price: 19.5, cat: 'Essen' },
  { name: 'Bayrisch Creme', price: 6.8, cat: 'Essen' },
];

export const ANDERE: MenuItem[] = [
  { name: 'Kaffee', price: 4.2, cat: 'Andere' },
  { name: 'Schnaps', price: 4.5, cat: 'Andere' },
  { name: 'Jägermeister', price: 4.5, cat: 'Andere' },
];

export const MENU: MenuItem[] = [...DRINKS, ...FOOD, ...ANDERE];

export const TABLES = Array.from({ length: 30 }, (_, i) => i + 1);

// First 4 drinks are the "Maß" hero tiles
export const MAS_ITEMS = DRINKS.slice(0, 4);
export const OTHER_DRINKS = DRINKS.slice(4);