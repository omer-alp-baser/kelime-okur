// Seviyeye göre klasik önerileri: [kitap adı, yazar]. Dokununca Gutenberg'de aranır.
const BOOKS = {
  en: {
    A: [['Aesop\'s Fables', 'Aesop'], ['The Tale of Peter Rabbit', 'Beatrix Potter']],
    B1: [['The Wonderful Wizard of Oz', 'L. Frank Baum'], ['The Secret Garden', 'F. H. Burnett'], ['Alice\'s Adventures in Wonderland', 'Lewis Carroll']],
    B2: [['The Adventures of Sherlock Holmes', 'A. Conan Doyle'], ['The Time Machine', 'H. G. Wells'], ['Treasure Island', 'R. L. Stevenson']],
    C: [['Pride and Prejudice', 'Jane Austen'], ['Frankenstein', 'Mary Shelley'], ['The Picture of Dorian Gray', 'Oscar Wilde']],
  },
  de: {
    A: [['Der Struwwelpeter', 'Heinrich Hoffmann']],
    B1: [['Märchen Grimm', 'Brüder Grimm'], ['Immensee', 'Theodor Storm']],
    B2: [['Die Verwandlung', 'Franz Kafka'], ['Aus dem Leben eines Taugenichts', 'Eichendorff']],
    C: [['Die Leiden des jungen Werther', 'Goethe'], ['Buddenbrooks', 'Thomas Mann']],
  },
  fr: {
    A: [['Contes Perrault', 'Charles Perrault']],
    B1: [['Les malheurs de Sophie', 'Comtesse de Ségur']],
    B2: [['Le tour du monde en quatre-vingts jours', 'Jules Verne']],
    C: [['Candide', 'Voltaire'], ['Madame Bovary', 'Gustave Flaubert']],
  },
  es: {
    A: [['Fábulas Samaniego', 'F. M. Samaniego']],
    B1: [['Marianela', 'Benito Pérez Galdós']],
    B2: [['Cuentos de amor de locura y de muerte', 'Horacio Quiroga'], ['La barraca', 'Blasco Ibáñez']],
    C: [['Niebla', 'Miguel de Unamuno'], ['Don Quijote', 'Cervantes']],
  },
  it: {
    A: [['Le avventure di Pinocchio', 'Carlo Collodi']],
    B1: [['Le avventure di Pinocchio', 'Carlo Collodi']],
    B2: [['Le tigri di Mompracem', 'Emilio Salgari'], ['Il fu Mattia Pascal', 'Luigi Pirandello']],
    C: [['I promessi sposi', 'Alessandro Manzoni']],
  },
  pt: {
    A: [['Contos para a infância', 'Guerra Junqueiro']],
    B1: [['Contos para a infância', 'Guerra Junqueiro']],
    B2: [['Dom Casmurro', 'Machado de Assis'], ['A cidade e as serras', 'Eça de Queirós']],
    C: [['Os Maias', 'Eça de Queirós']],
  },
};
const BAND = { A1: 'A', A2: 'A', B1: 'B1', B2: 'B2', C1: 'C', C2: 'C' };
export const suggestFor = (lang, level) => (BOOKS[lang]?.[BAND[level]] || []).map(([title, author]) => ({ title, author }));
