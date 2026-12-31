// The cast: every app wears the face of someone who opened the way in its craft, the same person its icon draws.
// Cut-outs live in assets/figures/<id>-320.webp and -760.webp (760 px wide, `height` px high). `scale` evens out the size
// of the heads when they stand together. Nodalix OS and the Launcher have no portrait: their mark stands in.
export const cast = {
  abaco: { name: 'Carl Friedrich Gauss', years: '1777–1855', height: 722, scale: 1 },
  agora: { name: 'Alexander Graham Bell', years: '1847–1922', height: 725, scale: 1 },
  anima: { name: 'Émile Cohl', years: '1857–1938', height: 789, scale: 0.86 },
  brujula: { name: 'Juan Sebastián Elcano', years: 'c. 1486–1526', height: 811, scale: 1.12 },
  buzon: { name: 'Rowland Hill', years: '1795–1879', height: 708, scale: 1.14 },
  celdas: { name: 'Blaise Pascal', years: '1623–1662', height: 755, scale: 0.92 },
  circuito: { name: 'Gustav Kirchhoff', years: '1824–1887', height: 700, scale: 1.05 },
  codigo: { name: 'Alan Turing', years: '1912–1954', height: 718, scale: 1.05 },
  forja: { name: 'Gustave Eiffel', years: '1832–1923', height: 736, scale: 0.98 },
  hito: { name: 'Lillian Moller Gilbreth', years: '1878–1972', height: 805, scale: 0.95 },
  lamina: { name: 'Marco Tulio Cicerón', years: '', height: 935, scale: 0.84 },
  letra: { name: 'Miguel de Cervantes', years: '1547–1616', height: 687, scale: 1.12 },
  lienzo: { name: 'Diego Velázquez', years: '1599–1660', height: 746, scale: 0.92 },
  lumbre: { name: 'Leonardo Torres Quevedo', years: '1852–1936', height: 724, scale: 1.15 },
  luz: { name: 'Louis Daguerre', years: '1787–1851', height: 668, scale: 1.2 },
  // Cut from Julius Schaarwächter's 1884 photograph (public domain, Wikimedia Commons).
  onda: { name: 'Hermann von Helmholtz', years: '1821–1894', height: 885, scale: 0.84 },
  orbe: { name: 'John von Neumann', years: '1903–1957', height: 735, scale: 0.98 },
  papel: { name: 'Aldo Manucio', years: 'c. 1449–1515', height: 944, scale: 0.78 },
  pliego: { name: 'Benjamin Franklin', years: '1706–1790', height: 778, scale: 1.08 },
  pluma: { name: 'René Descartes', years: '1596–1650', height: 837, scale: 0.9 },
  pulso: { name: 'Eadweard Muybridge', years: '1830–1904', height: 818, scale: 0.94 },
  relieve: { name: 'Miguel Ángel', years: '1475–1564', height: 774, scale: 0.94 },
  toma: { name: 'Georges Méliès', years: '1861–1938', height: 688, scale: 0.98 },
  torno: { name: 'Henry Maudslay', years: '1771–1831', height: 751, scale: 1.14 },
  trama: { name: 'Charles Babbage', years: '1791–1871', height: 696, scale: 1.14 },
  vinilo: { name: 'Ludwig van Beethoven', years: '1770–1827', height: 830, scale: 0.92 },
  vortia: { name: 'Daniel Bernoulli', years: '1700–1782', height: 824, scale: 0.88 },
  nodalix: { name: '', years: '', height: 760, scale: 0.8 },
  launcher: { name: '', years: '', height: 760, scale: 0.8 },
};

// The group photo of the home page, back row first. On wide screens the rows hold 10, 8 and 9; the back row stands
// closer together and the others fall between the two in front of them; on phones the same order makes five rows of five or six.
export const rows = [
  ['luz', 'brujula', 'lumbre', 'torno', 'onda', 'abaco', 'trama', 'circuito', 'forja', 'relieve'],
  ['letra', 'pliego', 'codigo', 'orbe', 'hito', 'toma', 'buzon', 'celdas'],
  ['papel', 'vinilo', 'agora', 'lienzo', 'vortia', 'pulso', 'pluma', 'lamina', 'anima'],
];
