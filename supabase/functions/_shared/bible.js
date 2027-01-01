// Plan de lectura de la Biblia (66 libros, 1.189 capítulos), desde Génesis 1.
const B = (name, en, ch, t) => ({ name, en, ch, t })

export const BOOKS = [
  B('Génesis', 'Genesis', 50, 'AT'), B('Éxodo', 'Exodus', 40, 'AT'), B('Levítico', 'Leviticus', 27, 'AT'), B('Números', 'Numbers', 36, 'AT'),
  B('Deuteronomio', 'Deuteronomy', 34, 'AT'), B('Josué', 'Joshua', 24, 'AT'), B('Jueces', 'Judges', 21, 'AT'), B('Rut', 'Ruth', 4, 'AT'),
  B('1 Samuel', '1 Samuel', 31, 'AT'), B('2 Samuel', '2 Samuel', 24, 'AT'), B('1 Reyes', '1 Kings', 22, 'AT'), B('2 Reyes', '2 Kings', 25, 'AT'),
  B('1 Crónicas', '1 Chronicles', 29, 'AT'), B('2 Crónicas', '2 Chronicles', 36, 'AT'), B('Esdras', 'Ezra', 10, 'AT'), B('Nehemías', 'Nehemiah', 13, 'AT'),
  B('Ester', 'Esther', 10, 'AT'), B('Job', 'Job', 42, 'AT'), B('Salmos', 'Psalms', 150, 'AT'), B('Proverbios', 'Proverbs', 31, 'AT'),
  B('Eclesiastés', 'Ecclesiastes', 12, 'AT'), B('Cantares', 'Song of Songs', 8, 'AT'), B('Isaías', 'Isaiah', 66, 'AT'), B('Jeremías', 'Jeremiah', 52, 'AT'),
  B('Lamentaciones', 'Lamentations', 5, 'AT'), B('Ezequiel', 'Ezekiel', 48, 'AT'), B('Daniel', 'Daniel', 12, 'AT'), B('Oseas', 'Hosea', 14, 'AT'),
  B('Joel', 'Joel', 3, 'AT'), B('Amós', 'Amos', 9, 'AT'), B('Abdías', 'Obadiah', 1, 'AT'), B('Jonás', 'Jonah', 4, 'AT'),
  B('Miqueas', 'Micah', 7, 'AT'), B('Nahúm', 'Nahum', 3, 'AT'), B('Habacuc', 'Habakkuk', 3, 'AT'), B('Sofonías', 'Zephaniah', 3, 'AT'),
  B('Hageo', 'Haggai', 2, 'AT'), B('Zacarías', 'Zechariah', 14, 'AT'), B('Malaquías', 'Malachi', 4, 'AT'),
  B('Mateo', 'Matthew', 28, 'NT'), B('Marcos', 'Mark', 16, 'NT'), B('Lucas', 'Luke', 24, 'NT'), B('Juan', 'John', 21, 'NT'),
  B('Hechos', 'Acts', 28, 'NT'), B('Romanos', 'Romans', 16, 'NT'), B('1 Corintios', '1 Corinthians', 16, 'NT'), B('2 Corintios', '2 Corinthians', 13, 'NT'),
  B('Gálatas', 'Galatians', 6, 'NT'), B('Efesios', 'Ephesians', 6, 'NT'), B('Filipenses', 'Philippians', 4, 'NT'), B('Colosenses', 'Colossians', 4, 'NT'),
  B('1 Tesalonicenses', '1 Thessalonians', 5, 'NT'), B('2 Tesalonicenses', '2 Thessalonians', 3, 'NT'), B('1 Timoteo', '1 Timothy', 6, 'NT'), B('2 Timoteo', '2 Timothy', 4, 'NT'),
  B('Tito', 'Titus', 3, 'NT'), B('Filemón', 'Philemon', 1, 'NT'), B('Hebreos', 'Hebrews', 13, 'NT'), B('Santiago', 'James', 5, 'NT'),
  B('1 Pedro', '1 Peter', 5, 'NT'), B('2 Pedro', '2 Peter', 3, 'NT'), B('1 Juan', '1 John', 5, 'NT'), B('2 Juan', '2 John', 1, 'NT'),
  B('3 Juan', '3 John', 1, 'NT'), B('Judas', 'Jude', 1, 'NT'), B('Apocalipsis', 'Revelation', 22, 'NT'),
]

export const TOTAL_CHAPTERS = BOOKS.reduce((a, b) => a + b.ch, 0)

// Índice acumulado: capítulos antes de cada libro
const STARTS = BOOKS.reduce((acc, b, i) => (acc.push(i === 0 ? 0 : acc[i - 1] + BOOKS[i - 1].ch), acc), [])

/** pos = capítulos ya leídos (0 = empezar en Génesis 1). Devuelve el siguiente capítulo a leer. */
export function nextChapter(pos) {
  const p = Math.max(0, Math.min(TOTAL_CHAPTERS - 1, pos))
  let i = BOOKS.length - 1
  while (i > 0 && STARTS[i] > p) i--
  return { book: BOOKS[i], bookIndex: i, chapter: p - STARTS[i] + 1, done: pos >= TOTAL_CHAPTERS }
}

export const posOf = (bookIndex, chapter) => STARTS[bookIndex] + chapter - 1

/** Texto "Génesis 1–3" para un rango de capítulos leídos [from, to). */
export function rangeLabel(from, to) {
  if (to <= from) return ''
  const a = nextChapter(from)
  const b = nextChapter(to - 1)
  if (a.bookIndex === b.bookIndex) return a.chapter === b.chapter ? `${a.book.name} ${a.chapter}` : `${a.book.name} ${a.chapter}–${b.chapter}`
  return `${a.book.name} ${a.chapter} – ${b.book.name} ${b.chapter}`
}

/** Enlace para leer el capítulo en línea (Reina-Valera 1960). */
export const readLink = (pos) => {
  const { book, chapter } = nextChapter(pos)
  return `https://www.biblegateway.com/passage/?search=${encodeURIComponent(`${book.en} ${chapter}`)}&version=RVR1960`
}
