// Frucht-Hierarchie: kleine Früchte verschmelzen zu größeren
// radius bestimmt die physikalische Größe im Spiel
const FRUITS = [
  { name: 'Kirsche',      radius: 22,  color: '#E53935', border: '#B71C1C', score: 1,  emoji: '🍒' },
  { name: 'Erdbeere',     radius: 30,  color: '#F06292', border: '#880E4F', score: 3,  emoji: '🍓' },
  { name: 'Traube',       radius: 38,  color: '#AB47BC', border: '#4A148C', score: 6,  emoji: '🍇' },
  { name: 'Zitrone',      radius: 48,  color: '#FDD835', border: '#F57F17', score: 10, emoji: '🍋' },
  { name: 'Orange',       radius: 58,  color: '#FF8F00', border: '#E65100', score: 15, emoji: '🍊' },
  { name: 'Apfel',        radius: 68,  color: '#D32F2F', border: '#B71C1C', score: 21, emoji: '🍎' },
  { name: 'Birne',        radius: 80,  color: '#8BC34A', border: '#33691E', score: 28, emoji: '🍐' },
  { name: 'Pfirsich',     radius: 92,  color: '#FF7043', border: '#BF360C', score: 36, emoji: '🍑' },
  { name: 'Ananas',       radius: 106, color: '#FDD835', border: '#F57F17', score: 45, emoji: '🍍' },
  { name: 'Melone',       radius: 120, color: '#66BB6A', border: '#2E7D32', score: 55, emoji: '🍈' },
  { name: 'Wassermelone', radius: 137, color: '#4CAF50', border: '#1B5E20', score: 66, emoji: '🍉' },
];
