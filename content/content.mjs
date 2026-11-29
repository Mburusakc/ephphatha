// Shared copy for both prototypes (French). Facts come from the live site (ephphatha.africa) through
// redesign/src/content/*.js; the short phrases of the two design mock-ups ("EPHPHATHA Redesign Directions")
// are kept word for word. Nothing is invented: no testimonials, figures, partners or credentials.
import { frDeep } from './typo.mjs';

export const SITE = {
  name: 'EPHPHATHA',
  url: 'https://ephphatha.africa',
  email: 'contact@ephphatha.africa',
  phoneDisplay: '+243 823 960 150',
  phoneHref: 'tel:+243823960150',
  whatsapp: '243823960150',
  city: 'Kinshasa, RD Congo',
};

export const waLink = (text = '') =>
  `https://wa.me/${SITE.whatsapp}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
export const WA_DEFAULT = 'Bonjour EPHPHATHA, je souhaite en savoir plus sur vos accompagnements linguistiques.';

// The six services of the live site. `available` mirrors the live site: only mentorship and external training
// can be booked today; the four others show "Bientôt".
export const SERVICES = frDeep([
  {
    id: 'mentorship',
    title: 'Mentorship & Coaching',
    kicker: 'Accompagnement individuel',
    short: 'Un suivi individuel adapté à votre niveau et à vos objectifs.',
    cardText: 'Suivi personnalisé selon votre niveau et vos objectifs.',
    long: "Notre objectif est de rendre l'apprentissage épanouissant : vivre la langue en constatant vos propres progrès, en faisant le pont entre ce que vous savez et ce que vous êtes capable d'exprimer. Votre mentor vous accompagne individuellement pour vous aider à mieux vous connaître comme apprenant, à vous épanouir et à gagner en autonomie.",
    details: [
      'Séances de 45 à 60 minutes par jour',
      'Du lundi au vendredi, samedi et dimanche en option',
      'Un mois : 2 sessions de 2 semaines',
      'Messages illimités, appels entre 9 h et 18 h',
      'Lieu prévu par le mentor ou proposé par vous',
      'Accès aux activités collectives pendant 2 mois, dès leur ouverture',
      'Première prise de contact gratuite',
    ],
    price: {
      rows: [
        { label: "Frais d'inscription", value: '50 $' },
        { label: 'Programme d\'un mois', note: 'payable en 2 tranches de 200 $', value: '400 $' },
      ],
      total: { label: 'Total', value: '450 $' },
      foot: 'La première prise de contact est gratuite. Le règlement est finalisé après la confirmation de votre inscription.',
    },
    image: 'mentorat',
    icon: 'user-check',
    status: 'available',
    cta: "Réserver l'essai gratuit",
  },
  {
    id: 'externe',
    title: 'Formations externes',
    kicker: 'Entreprises, écoles & groupes',
    short: 'Sur site ou en ligne, pour entreprises, écoles, organisations, familles et groupes.',
    cardText: 'Sur site pour entreprises, écoles et organisations.',
    long: "Les formations extérieures sont l'occasion de partager notre savoir-faire sur l'instinct d'acquisition et sur les méthodes pour le mettre en pratique, de manière efficace et adaptée à un domaine précis : familial, éducatif, professionnel, public ou international.",
    details: [
      'Programme construit à partir des informations que vous nous donnez',
      'En ligne ou en présentiel, sur votre site',
      'Calendrier adapté à votre organisation',
      'Tarif dégressif, à partir de 30 $ par participant',
    ],
    price: null,
    image: 'entreprises',
    icon: 'building',
    status: 'available',
    cta: 'Demander une proposition',
    mode: 'quote',   // opens the trial dialog as a single-step proposal request (no goal / level questions)
  },
  {
    id: 'club',
    title: 'Club de pratique',
    kicker: 'Pratique en groupe',
    short: "Pratiquer en groupe, dans une ambiance amicale : actualité, jeux et échanges d'opinions.",
    cardText: 'Pratique en groupe, actualité, jeux et débats.',
    long: "Le club de pratique encourage le dialogue et le débat entre des membres de cultures et de milieux différents, dans un cadre chaleureux où chacun peut exposer son point de vue sur l'actualité, des jeux ou des sujets de société.",
    details: ['15 à 20 personnes', '1 h 30 par séance', '12 séances par mois : lundi, mercredi, vendredi', "Chaque sujet est choisi à l'avance", 'Essai gratuit pour découvrir les activités'],
    price: null,
    image: 'club',
    icon: 'chat',
    status: 'soon',
  },
  {
    id: 'formation',
    title: 'Formations collectives',
    kicker: 'Séminaires interactifs',
    short: 'Des séminaires en groupe qui mêlent présentations et débats pour apprendre les langues par instinct.',
    cardText: 'Cours et discussions pour apprendre par instinct.',
    long: "Les formations en groupe prennent la forme de séminaires interactifs, entre présentations dynamiques et débats animés. Les participants posent leurs questions et échangent : la langue s'apprend en la pratiquant.",
    details: ['Une fois par mois', '20 à 25 personnes', "2 heures d'échanges", 'Réservation de votre place en ligne'],
    price: null,
    image: 'formations',
    icon: 'book',
    status: 'soon',
  },
  {
    id: 'events',
    title: 'Événements',
    kicker: 'Conférences & tables rondes',
    short: 'Conférences, ateliers et tables rondes pour promouvoir les langues et la recherche dans ce domaine.',
    cardText: 'Conférences, ateliers et tables rondes autour des langues.',
    long: "Des conférences, des ateliers et des tables rondes pour promouvoir l'usage des langues et faire connaître les avancées scientifiques du domaine, avec des chercheurs, des professionnels et des passionnés invités.",
    details: ['Tous les 3 mois', '50 à 60 personnes', 'Sur invitation et réservation'],
    price: null,
    image: 'evenements',
    icon: 'calendar',
    status: 'soon',
  },
  {
    id: 'partenariat',
    title: 'Bénévolat & partenariat',
    kicker: 'Rejoindre le projet',
    short: 'Pour les personnes, institutions et entreprises qui partagent nos intérêts et veulent agir avec nous.',
    cardText: 'Rejoindre le projet comme bénévole ou comme partenaire.',
    long: "Le bénévolat et le partenariat permettent à des personnes, des institutions et des entreprises qui partagent nos intérêts de travailler ensemble, d'explorer de nouvelles opportunités et d'ouvrir de nouveaux horizons.",
    details: ['Vous choisissez votre profil : bénévole ou partenaire', 'Vous nous présentez votre parcours et vos motivations', 'Nous revenons vers vous pour définir la collaboration'],
    price: null,
    image: 'partenariat',
    icon: 'heart',
    status: 'soon',
  },
]);

export const LANGUAGES = frDeep({
  available: [
    { name: 'Français', native: 'Français', line: 'La langue de Molière, à maîtriser avec confiance.' },
    { name: 'Anglais', native: 'English', line: 'Pour ouvrir vos horizons internationaux.' },
    { name: 'Portugais', native: 'Português', line: 'Une langue vibrante, en pleine expansion.' },
  ],
  soon: [
    { name: 'Lingala', native: 'Lingála', line: 'La langue de Kinshasa.' },
    { name: 'Swahili', native: 'Kiswahili', line: "La langue de l'Afrique de l'Est." },
    { name: 'Espagnol', native: 'Español', line: 'La langue de Cervantes.' },
  ],
});

// The three steps of the mock-ups; `detail` comes from the four-step journey of the live-site redesign.
export const STEPS = frDeep([
  { title: 'Évaluation gratuite', text: 'On mesure votre niveau réel.',
    detail: "Une première prise de contact, offerte : nous parlons de vos objectifs et de vos disponibilités, et vous découvrez notre façon de travailler avant de vous engager." },
  { title: 'Plan sur mesure', text: 'Selon vos objectifs et votre agenda.',
    detail: 'Les langues que vous parlez déjà, votre niveau estimé, votre objectif (professionnel, personnel, voyage) : votre parcours part de là.' },
  { title: 'Pratique et suivi', text: 'Séances, corrections, confiance.',
    detail: "De 45 à 60 minutes par jour, du lundi au vendredi, à l'heure et au lieu qui vous conviennent. Entre les séances, écrivez à votre mentor : messages illimités, appels entre 9 h et 18 h." },
]);

export const APPROACH = frDeep({
  title: 'Ephphatha signifie « ouvre-toi ».',
  lead: "EPHPHATHA est une organisation spécialisée dans le mentorat et l'accompagnement linguistique. Notre objectif principal : faciliter l'apprentissage autonome des langues.",
  nameText: "Ephphatha est un mot araméen qui signifie « ouvre-toi ». Il dit ce que nous cherchons à provoquer chez chaque apprenant : le moment où la langue cesse d'être une matière pour devenir une manière de s'exprimer. Notre devise le reprend : Be opened.",
  missionTitle: 'Notre mission',
  missions: [
    { title: 'Lever les obstacles', text: 'Repérer ce qui freine votre apprentissage et vous aider à le surmonter.' },
    { title: 'Apprendre par instinct', text: "Accélérer l'assimilation en stimulant l'instinct d'acquisition, celui qui nous a permis, enfants, d'apprendre notre première langue." },
    { title: 'Développer chaque personne', text: 'Renforcer les compétences individuelles de chaque apprenant, à son rythme.' },
    { title: 'S\'appuyer sur les bons outils', text: "Promouvoir l'usage des outils technologiques disponibles pour apprendre au quotidien." },
  ],
  benefitsTitle: 'Ce que vous y gagnez',
  benefits: ['La confiance en soi', "La liberté de vous exprimer sans craindre l'erreur", 'La fluidité du discours', "L'ouverture aux conseils, aux critiques constructives et aux corrections"],
});

export const FAQ = frDeep([
  { q: 'Combien coûte le mentorat individuel ?',
    a: "450 $ pour un mois d'accompagnement : 50 $ de frais d'inscription et 400 $ de programme, payables en deux tranches de 200 $. Le règlement est finalisé après la confirmation de votre inscription." },
  { q: "Comment se passe l'essai gratuit ?",
    a: "Vous cliquez sur « Réserver un essai gratuit » et nous laissez vos coordonnées. L'équipe vous recontacte pour organiser une première prise de contact avec votre mentor." },
  { q: 'Où ont lieu les séances ?',
    a: "Le lieu est prévu par votre mentor ou proposé par vous. Pour les entreprises et les groupes, la formation peut se dérouler en ligne ou en présentiel, sur votre site." },
  { q: 'Accompagnez-vous les enfants ?',
    a: "Oui. Nous accompagnons les adultes comme les enfants. Les familles, les écoles et les associations peuvent aussi demander une formation pour un groupe." },
  { q: "Quelles langues pouvez-vous m'enseigner ?",
    a: "Le français, l'anglais et le portugais. Le lingala, le swahili et l'espagnol arrivent bientôt." },
  { q: 'Quels moyens de paiement acceptez-vous ?',
    a: "Pour les entreprises et les groupes : virement bancaire, mobile money ou espèces. Pour le mentorat individuel, les modalités vous sont précisées à la confirmation de votre inscription." },
]);

// Trial-booking choices: same options as the live registration form (languages, goal, level, slots).
export const TRIAL = {
  languages: ['Français', 'Anglais', 'Portugais'],
  goals: ['Professionnel', 'Personnel', 'Voyage', 'Loisir', 'Autre'],
  levels: ['Débutant', 'Intermédiaire', 'Avancé'],
  slots: ['Matin', 'Après-midi', 'Soir'],
};

export const FOOTER = frDeep({
  tagline: 'Mentorat & accompagnement linguistique à Kinshasa.',
  motto: 'Be opened.',
  rights: 'EPHPHATHA : le fondateur et les co-fondateurs. Tous droits réservés.',
});

