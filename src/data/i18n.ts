import type { DogSex, DogSize, DogStatus } from './dog-schema';

export const LANGS = ['el', 'en'] as const;
export type Lang = (typeof LANGS)[number];

export interface Messages {
  skipToContent: string;
  navLabel: string;
  navDogs: string;
  navContact: string;
  donate: string;
  homeTitle: string;
  dogsTitle: string;
  heroCta: string;
  lookingForHome: string;
  allDogs: string;
  contactTitle: string;
  donateTitle: string;
  noAvailableDogs: string;
  noAdoptedDogs: string;
  dogCategoriesLabel: string;
  tabAvailable: string;
  tabAdopted: string;
  factStatus: string;
  factSex: string;
  factAge: string;
  factSize: string;
  factBreed: string;
  sectionDescription: string;
  sectionTemperament: string;
  sectionHealth: string;
  sectionAfterAdoption: string;
  adoptContactButton: string;
  contactDialogTitle: (dogName: string) => string;
  contactEmailSubject: (dogName: string) => string;
  contactPhone: string;
  contactEmail: string;
  close: string;
  backToTop: string;
  switchThemeToLight: string;
  switchThemeToDark: string;
  switchLanguageLabel: string;
  switchLanguageText: string;
  previous: string;
  next: string;
  zoomPhoto: (label: string) => string;
  playVideo: (label: string) => string;
  photoAlt: (name: string, index: number) => string;
  videoAlt: (name: string, index: number, total: number) => string;
  galleryLabel: (name: string) => string;
  lightboxLabel: (name: string) => string;
  thumbPhotoLabel: (index: number, total: number) => string;
  thumbVideoLabel: (index: number, total: number) => string;
  afterAdoptionLabel: (name: string) => string;
  sex: Record<DogSex, string>;
  status: Record<DogStatus, string>;
  size: Record<DogSize, string>;
}

const messages: Record<Lang, Messages> = {
  el: {
    skipToContent: 'Μετάβαση στο περιεχόμενο',
    navLabel: 'Κύρια πλοήγηση',
    navDogs: 'Σκύλοι',
    navContact: 'Επικοινωνία',
    donate: 'Δωρεά',
    homeTitle: 'Αρχική',
    dogsTitle: 'Σκύλοι',
    heroCta: 'Γνώρισε τα σκυλιά',
    lookingForHome: 'Ψάχνουν σπίτι',
    allDogs: 'Όλοι οι σκύλοι',
    contactTitle: 'Επικοινωνία',
    donateTitle: 'Δωρεά',
    noAvailableDogs: 'Δεν υπάρχουν σκύλοι προς υιοθεσία αυτή τη στιγμή.',
    noAdoptedDogs: 'Δεν υπάρχουν ακόμη υιοθετημένοι σκύλοι.',
    dogCategoriesLabel: 'Κατηγορίες σκύλων',
    tabAvailable: 'Ψάχνουν σπίτι',
    tabAdopted: 'Βρήκαν σπίτι',
    factStatus: 'Κατάσταση',
    factSex: 'Φύλο',
    factAge: 'Ηλικία',
    factSize: 'Μέγεθος',
    factBreed: 'Ράτσα',
    sectionDescription: 'Περιγραφή',
    sectionTemperament: 'Χαρακτήρας',
    sectionHealth: 'Υγεία',
    sectionAfterAdoption: 'Μετά την υιοθεσία',
    adoptContactButton: 'Επικοινωνία για υιοθεσία',
    contactDialogTitle: (name) => `Επικοινωνία για ${name}`,
    contactEmailSubject: (name) => `Ενδιαφέρον υιοθεσίας: ${name}`,
    contactPhone: 'Τηλέφωνο',
    contactEmail: 'Email',
    close: 'Κλείσιμο',
    backToTop: 'Επιστροφή στην κορυφή',
    switchThemeToLight: 'Αλλαγή σε ανοιχτό θέμα',
    switchThemeToDark: 'Αλλαγή σε σκοτεινό θέμα',
    switchLanguageLabel: 'Switch to English',
    switchLanguageText: 'EN',
    previous: 'Προηγούμενο',
    next: 'Επόμενο',
    zoomPhoto: (label) => `Μεγέθυνση φωτογραφίας: ${label}`,
    playVideo: (label) => `Αναπαραγωγή βίντεο: ${label}`,
    photoAlt: (name, index) => `${name} — φωτογραφία ${index}`,
    videoAlt: (name, index, total) =>
      total > 1 ? `${name} — βίντεο ${index}` : `${name} — βίντεο`,
    galleryLabel: (name) => `Φωτογραφίες και βίντεο: ${name}`,
    lightboxLabel: (name) => `Προβολή: ${name}`,
    thumbPhotoLabel: (index, total) => `Φωτογραφία (${index} από ${total})`,
    thumbVideoLabel: (index, total) => `Βίντεο (${index} από ${total})`,
    afterAdoptionLabel: (name) => `${name} — μετά την υιοθεσία`,
    sex: {
      male: 'Αρσενικό',
      female: 'Θηλυκό',
    },
    status: {
      available: 'Προς υιοθεσία',
      pending: 'Σε διαδικασία υιοθεσίας',
      adopted: 'Υιοθετήθηκε',
    },
    size: {
      small: 'Μικρό',
      medium: 'Μεσαίο',
      large: 'Μεγάλο',
    },
  },
  en: {
    skipToContent: 'Skip to content',
    navLabel: 'Main navigation',
    navDogs: 'Dogs',
    navContact: 'Contact',
    donate: 'Donate',
    homeTitle: 'Home',
    dogsTitle: 'Dogs',
    heroCta: 'Meet the dogs',
    lookingForHome: 'Looking for a home',
    allDogs: 'All dogs',
    contactTitle: 'Contact',
    donateTitle: 'Donate',
    noAvailableDogs: 'There are no dogs available for adoption right now.',
    noAdoptedDogs: 'No adopted dogs listed yet.',
    dogCategoriesLabel: 'Dog categories',
    tabAvailable: 'Looking for a home',
    tabAdopted: 'Found a home',
    factStatus: 'Status',
    factSex: 'Sex',
    factAge: 'Age',
    factSize: 'Size',
    factBreed: 'Breed',
    sectionDescription: 'About',
    sectionTemperament: 'Temperament',
    sectionHealth: 'Health',
    sectionAfterAdoption: 'After adoption',
    adoptContactButton: 'Contact about adoption',
    contactDialogTitle: (name) => `Contact about ${name}`,
    contactEmailSubject: (name) => `Adoption enquiry: ${name}`,
    contactPhone: 'Phone',
    contactEmail: 'Email',
    close: 'Close',
    backToTop: 'Back to top',
    switchThemeToLight: 'Switch to light theme',
    switchThemeToDark: 'Switch to dark theme',
    switchLanguageLabel: 'Αλλαγή σε Ελληνικά',
    switchLanguageText: 'GR',
    previous: 'Previous',
    next: 'Next',
    zoomPhoto: (label) => `Zoom photo: ${label}`,
    playVideo: (label) => `Play video: ${label}`,
    photoAlt: (name, index) => `${name} — photo ${index}`,
    videoAlt: (name, index, total) =>
      total > 1 ? `${name} — video ${index}` : `${name} — video`,
    galleryLabel: (name) => `Photos and videos: ${name}`,
    lightboxLabel: (name) => `Gallery: ${name}`,
    thumbPhotoLabel: (index, total) => `Photo (${index} of ${total})`,
    thumbVideoLabel: (index, total) => `Video (${index} of ${total})`,
    afterAdoptionLabel: (name) => `${name} — after adoption`,
    sex: {
      male: 'Male',
      female: 'Female',
    },
    status: {
      available: 'Available',
      pending: 'Adoption pending',
      adopted: 'Adopted',
    },
    size: {
      small: 'Small',
      medium: 'Medium',
      large: 'Large',
    },
  },
};

export function t(lang: Lang): Messages {
  return messages[lang];
}

export function otherLang(lang: Lang): Lang {
  return lang === 'el' ? 'en' : 'el';
}

export function localePath(lang: Lang, path = ''): string {
  const clean = path.replace(/^\/+/, '');
  const prefix = lang === 'en' ? 'en/' : '';
  return `${import.meta.env.BASE_URL}${prefix}${clean}`;
}

// Convert the current pathname to the matching page in the other language.
export function switchLangPath(pathname: string, from: Lang): string {
  const base = import.meta.env.BASE_URL;
  const rel = pathname.startsWith(base)
    ? pathname.slice(base.length)
    : pathname;
  const withoutLang =
    from === 'en' ? rel.replace(/^en(?:\/|$)/, '') : rel.replace(/^\/+/, '');
  return localePath(otherLang(from), withoutLang);
}
