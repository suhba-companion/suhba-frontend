// Generiert aus Suhba_Azkar_Duas_Alltag_bereinigt.xlsx — nicht von Hand bearbeiten.
// Neu erzeugen: python3 scripts/azkar-import/import_azkar.py scripts/azkar-import/Suhba_Azkar_Duas_Alltag_bereinigt.xlsx frontend/suhba/src/data

import type { Dhikr } from '../types'

export const DHIKR_LIST: Dhikr[] = [
  {
    id: "dhikr-1",
    title: "Tasbīḥ",
    ar: "سُبْحَانَ اللّٰهِ",
    latin: "Subḥānallāh",
    de: "Gepriesen sei Allah.",
    count: "33×",
    when: "33x nach jedem Pflichtgebet",
    source: "Muslim 597",
    grading: "Sahih"
  },
  {
    id: "dhikr-2",
    title: "Taḥmīd",
    ar: "الْحَمْدُ لِلّٰهِ",
    latin: "Al-ḥamdu lillāh",
    de: "Alles Lob gebührt Allah.",
    count: "33×",
    when: "33x nach jedem Pflichtgebet",
    source: "Muslim 597",
    grading: "Sahih"
  },
  {
    id: "dhikr-3",
    title: "Takbīr",
    ar: "اللّٰهُ أَكْبَرُ",
    latin: "Allāhu akbar",
    de: "Allah ist der Größte.",
    count: "33×",
    when: "33x nach jedem Pflichtgebet",
    source: "Muslim 597",
    grading: "Sahih"
  },
  {
    id: "dhikr-4",
    title: "Tahlīl zum Abschluss",
    ar: "لَا إِلٰهَ إِلَّا اللّٰهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ",
    latin: "Lā ilāha illallāhu waḥdahū lā sharīka lah, lahul-mulku wa lahul-ḥamd, wa huwa ʿalā kulli shay'in qadīr",
    de: "Es gibt keinen Gott außer Allah allein, Er hat keinen Partner. Ihm gehört die Herrschaft und Ihm gebührt das Lob, und Er hat Macht über alle Dinge.",
    count: "1×",
    when: "1x als Hundertstes",
    source: "Muslim 597",
    grading: "Sahih",
    note: "Wer das sagt, dem werden seine Sünden vergeben, selbst wenn sie so viel wären wie der Schaum des Meeres."
  },
  {
    id: "dhikr-5",
    title: "Die vier liebsten Worte",
    ar: "سُبْحَانَ اللّٰهِ، وَالْحَمْدُ لِلّٰهِ، وَلَا إِلٰهَ إِلَّا اللّٰهُ، وَاللّٰهُ أَكْبَرُ",
    latin: "Subḥānallāh, wal-ḥamdu lillāh, wa lā ilāha illallāh, wallāhu akbar",
    de: "Gepriesen sei Allah, alles Lob gebührt Allah, es gibt keinen Gott außer Allah, und Allah ist der Größte.",
    count: "∞",
    when: "jederzeit",
    source: "Muslim 2137",
    grading: "Sahih",
    note: "„Die Allah liebsten Worte sind vier … es schadet dir nicht, mit welchem du beginnst.“"
  },
  {
    id: "dhikr-6",
    title: "Zwei leichte Worte, schwer auf der Waage",
    ar: "سُبْحَانَ اللّٰهِ وَبِحَمْدِهِ، سُبْحَانَ اللّٰهِ الْعَظِيمِ",
    latin: "Subḥānallāhi wa bi-ḥamdih, subḥānallāhil-ʿaẓīm",
    de: "Gepriesen sei Allah und gelobt sei Er, gepriesen sei Allah, der Gewaltige.",
    count: "∞",
    when: "jederzeit",
    source: "al-Bukhārī 6406, Muslim 2694",
    grading: "Sahih",
    note: "„Zwei Worte, leicht auf der Zunge, schwer auf der Waage, geliebt beim Allerbarmer.“"
  },
  {
    id: "dhikr-7",
    title: "Lā ḥawla wa lā quwwata illā billāh",
    ar: "لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللّٰهِ",
    latin: "Lā ḥawla wa lā quwwata illā billāh",
    de: "Es gibt keine Kraft und keine Macht außer bei Allah.",
    count: "∞",
    when: "jederzeit",
    source: "al-Bukhārī 6384, Muslim 2704",
    grading: "Sahih",
    note: "„Ein Schatz aus den Schätzen des Paradieses.“"
  },
  {
    id: "dhikr-8",
    title: "Lā ilāha illallāhu waḥdahū (Tahlīl)",
    ar: "لَا إِلٰهَ إِلَّا اللّٰهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ",
    latin: "Lā ilāha illallāhu waḥdahū lā sharīka lah, lahul-mulku wa lahul-ḥamd, wa huwa ʿalā kulli shay'in qadīr",
    de: "Es gibt keinen Gott außer Allah allein, Er hat keinen Partner. Ihm gehört die Herrschaft und Ihm gebührt das Lob, und Er hat Macht über alle Dinge.",
    count: "100×",
    when: "100x am Tag",
    source: "al-Bukhārī 3293, Muslim 2691",
    grading: "Sahih",
    note: "Belegt ist die Zahl 100 am Tag. Die Variante „10× morgens und abends“ steht bei an-Nasāʾī und wurde gestrichen."
  },
  {
    id: "dhikr-9",
    title: "Istighfār",
    ar: "أَسْتَغْفِرُ اللّٰهَ وَأَتُوبُ إِلَيْهِ",
    latin: "Astaghfirullāha wa atūbu ilayh",
    de: "Ich bitte Allah um Vergebung und wende mich reuig zu Ihm.",
    count: "100×",
    when: "100x am Tag",
    source: "al-Bukhārī 6307 (70×), Muslim 2702 (100×)",
    grading: "Sahih",
    note: "Die Quellen sagen „am Tag“, nicht „morgens“."
  }
]
