// English and Portuguese texts of the prot2 page (French is the source language).
//
// How it works: the page is written in French. src/shared/i18n.js looks every displayed French text up in the
// dictionary built here and swaps it for the English or Portuguese one. Keys are the French texts themselves, taken
// from content.mjs / html.mjs / page.mjs, so a typo cannot silently break a link between a text and its translation:
// buildDictionary() throws if a text of content.mjs has no translation, and tests/qa.mjs checks the rendered page.
//
// STATUS: first draft written by Claude, to be read by a native speaker before any use outside the test preview
// (same status as the translations of the current-site preview: PT follows European / African spelling).
// To correct a wording, edit the line below and rebuild; to add a language, add a third value to every entry.
import { SERVICES, LANGUAGES, APPROACH, FAQ, TRIAL, FOOTER, SITE } from './content.mjs';
import { IMG_INFO, nb } from '../src/shared/html.mjs';

// Same normalisation as the engine (src/shared/i18n.js): spaces collapsed (U+202F and U+00A0 included),
// typographic apostrophe flattened, &nbsp; entity read as a space.
export const norm = s => String(s).replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').replace(/[’‘]/g, "'").trim();

const dict = { en: {}, pt: {} };
const owner = {};
function add(fr, en, pt) {
  if (typeof en !== 'string' || typeof pt !== 'string' || !en || !pt) throw new Error(`i18n: missing translation for "${fr}"`);
  const k = norm(fr);
  if (owner[k] !== undefined && (dict.en[k] !== en || dict.pt[k] !== pt)) throw new Error(`i18n: "${k}" is defined twice with different translations`);
  owner[k] = true; dict.en[k] = en; dict.pt[k] = pt;
}

/* ------------------------------------------------------------------ the six services */
const SVC = {
  mentorship: {
    title: ['Mentorship & Coaching', 'Mentorship & Coaching'],
    kicker: ['One-to-one support', 'Acompanhamento individual'],
    short: ['Individual follow-up tailored to your level and your goals.', 'Um acompanhamento individual adaptado ao seu nível e aos seus objetivos.'],
    cardText: ['Personalised follow-up based on your level and goals.', 'Acompanhamento personalizado segundo o seu nível e os seus objetivos.'],
    long: ['Our aim is to make learning fulfilling: to live the language by seeing your own progress, building the bridge between what you know and what you are able to express. Your mentor supports you one to one, helping you understand yourself better as a learner, to flourish and to become more autonomous.',
      'O nosso objetivo é tornar a aprendizagem gratificante: viver a língua ao constatar os seus próprios progressos, fazendo a ponte entre o que sabe e o que é capaz de exprimir. O seu mentor acompanha-o individualmente para o ajudar a conhecer-se melhor como aprendente, a realizar-se e a ganhar autonomia.'],
    details: [
      ['Sessions of 45 to 60 minutes a day', 'Sessões de 45 a 60 minutos por dia'],
      ['Monday to Friday, with Saturday and Sunday as an option', 'De segunda a sexta-feira, com sábado e domingo opcionais'],
      ['One month: 2 sessions of 2 weeks', 'Um mês: 2 sessões de 2 semanas'],
      ['Unlimited messages, calls between 9 am and 6 pm', 'Mensagens ilimitadas, chamadas entre as 9 h e as 18 h'],
      ['Venue set by the mentor or suggested by you', 'Local definido pelo mentor ou proposto por si'],
      ['Access to group activities for 2 months, as soon as they open', 'Acesso às atividades coletivas durante 2 meses, assim que abrirem'],
      ['Free first introductory contact', 'Primeiro contacto gratuito'],
    ],
    price: {
      rows: [[null, null], ['One-month programme', 'Programa de um mês']],
      foot: ['The first introductory contact is free. Payment is finalised once your registration is confirmed.', 'O primeiro contacto é gratuito. O pagamento é finalizado após a confirmação da sua inscrição.'],
    },
    cta: ['Book the free trial', 'Reservar a experiência gratuita'],
  },
  externe: {
    title: ['External training', 'Formações externas'],
    kicker: ['Companies, schools & groups', 'Empresas, escolas e grupos'],
    short: ['On site or online, for companies, schools, organisations, families and groups.', 'No local ou online, para empresas, escolas, organizações, famílias e grupos.'],
    cardText: ['On site for companies, schools and organisations.', 'No local, para empresas, escolas e organizações.'],
    long: ['External training is an opportunity to share our expertise on the acquisition instinct and on the methods to put it into practice, effectively and tailored to a specific field: family, education, professional, public or international.',
      'As formações externas são a oportunidade de partilhar o nosso saber-fazer sobre o instinto de aquisição e sobre os métodos para o pôr em prática, de forma eficaz e adaptada a um domínio específico: familiar, educativo, profissional, público ou internacional.'],
    details: [
      ['Programme built from the information you give us', 'Programa construído a partir das informações que nos fornece'],
      ['Online or in person, at your site', 'Online ou presencial, no seu local'],
      ['Schedule adapted to your organisation', 'Calendário adaptado à sua organização'],
      ['Sliding scale, from $30 per participant', 'Preço degressivo, a partir de 30 $ por participante'],
    ],
    cta: ['Request a proposal', 'Pedir uma proposta'],
  },
  club: {
    title: ['Practice club', 'Clube de prática'],
    kicker: ['Group practice', 'Prática em grupo'],
    short: ['Practise in a group, in a friendly atmosphere: current affairs, games and exchanges of opinion.', 'Praticar em grupo, num ambiente amigável: atualidade, jogos e troca de opiniões.'],
    cardText: ['Group practice, current affairs, games and debates.', 'Prática em grupo, atualidade, jogos e debates.'],
    long: ['The practice club encourages dialogue and debate among members from different cultures and backgrounds, in a warm setting where everyone can share their views on current affairs, games or social issues.',
      'O clube de prática incentiva o diálogo e o debate entre membros de culturas e meios diferentes, num ambiente acolhedor onde cada um pode expor o seu ponto de vista sobre a atualidade, jogos ou temas da sociedade.'],
    details: [
      ['15 to 20 people', '15 a 20 pessoas'],
      ['1 h 30 per session', '1 h 30 por sessão'],
      ['12 sessions a month: Monday, Wednesday, Friday', '12 sessões por mês: segunda, quarta e sexta-feira'],
      ['Each topic is chosen in advance', 'Cada tema é escolhido com antecedência'],
      ['Free trial to discover the activities', 'Experiência gratuita para descobrir as atividades'],
    ],
  },
  formation: {
    title: ['Group training', 'Formações coletivas'],
    kicker: ['Interactive seminars', 'Seminários interativos'],
    short: ['Group seminars that blend presentations and debates to learn languages by instinct.', 'Seminários em grupo que combinam apresentações e debates para aprender línguas por instinto.'],
    cardText: ['Lessons and discussions to learn by instinct.', 'Aulas e conversas para aprender por instinto.'],
    long: ['Group training takes the form of interactive seminars, mixing dynamic presentations and lively debates. Participants ask questions and exchange ideas: a language is learned by practising it.',
      'As formações em grupo assumem a forma de seminários interativos, entre apresentações dinâmicas e debates animados. Os participantes colocam questões e trocam ideias: aprende-se uma língua praticando-a.'],
    details: [
      ['Once a month', 'Uma vez por mês'],
      ['20 to 25 people', '20 a 25 pessoas'],
      ['2 hours of discussion', '2 horas de debate'],
      ['Book your place online', 'Reserve o seu lugar online'],
    ],
  },
  events: {
    title: ['Events', 'Eventos'],
    kicker: ['Conferences & round tables', 'Conferências e mesas-redondas'],
    short: ['Conferences, workshops and round tables to promote languages and research in this field.', 'Conferências, workshops e mesas-redondas para promover as línguas e a investigação nesta área.'],
    cardText: ['Conferences, workshops and round tables about languages.', 'Conferências, workshops e mesas-redondas em torno das línguas.'],
    long: ['Conferences, workshops and round tables to promote the use of languages and share the scientific advances of the field, with invited researchers, professionals and enthusiasts.',
      'Conferências, workshops e mesas-redondas para promover o uso das línguas e dar a conhecer os avanços científicos da área, com investigadores, profissionais e entusiastas convidados.'],
    details: [
      ['Every 3 months', 'De 3 em 3 meses'],
      ['50 to 60 people', '50 a 60 pessoas'],
      ['By invitation and booking', 'Mediante convite e reserva'],
    ],
  },
  partenariat: {
    title: ['Volunteering & partnership', 'Voluntariado e parceria'],
    kicker: ['Join the project', 'Juntar-se ao projeto'],
    short: ['For individuals, institutions and companies who share our interests and want to act with us.', 'Para pessoas, instituições e empresas que partilham os nossos interesses e querem agir connosco.'],
    cardText: ['Join the project as a volunteer or as a partner.', 'Juntar-se ao projeto como voluntário ou como parceiro.'],
    long: ['Volunteering and partnership let individuals, institutions and companies who share our interests work together, explore new opportunities and open up new horizons.',
      'O voluntariado e a parceria permitem que pessoas, instituições e empresas que partilham os nossos interesses trabalhem em conjunto, explorem novas oportunidades e abram novos horizontes.'],
    details: [
      ['You choose your profile: volunteer or partner', 'Escolhe o seu perfil: voluntário ou parceiro'],
      ['You tell us about your background and your motivations', 'Apresenta-nos o seu percurso e as suas motivações'],
      ['We get back to you to define the collaboration', 'Voltamos a contactá-lo para definir a colaboração'],
    ],
  },
};
const pick = ([en, pt], i) => (i === 0 ? en : pt);

for (const s of SERVICES) {
  const t = SVC[s.id];
  if (!t) throw new Error('i18n: no translation block for service ' + s.id);
  for (const key of ['title', 'kicker', 'short', 'cardText', 'long']) add(s[key], pick(t[key], 0), pick(t[key], 1));
  if (!t.details || t.details.length !== s.details.length) throw new Error(`i18n: ${s.id}: details count differs`);
  s.details.forEach((d, i) => add(d, t.details[i][0], t.details[i][1]));
  if (s.cta) add(s.cta, t.cta[0], t.cta[1]);
  if (s.price) {
    const rows = t.price.rows;
    s.price.rows.forEach((r, i) => { if (rows[i][0]) add(r.label, rows[i][0], rows[i][1]); });
    add(s.price.foot, t.price.foot[0], t.price.foot[1]);
  }
}

/* ------------------------------------------------------------------ languages (names, one-line descriptions) */
const LNAME = { Français: ['French', 'Francês'], Anglais: ['English', 'Inglês'], Portugais: ['Portuguese', 'Português'],
  Lingala: ['Lingala', 'Lingala'], Swahili: ['Swahili', 'Suaíli'], Espagnol: ['Spanish', 'Espanhol'] };
const LLINE = {
  Français: ['The language of Molière, to master with confidence.', 'A língua de Molière, para dominar com confiança.'],
  Anglais: ['To open up your international horizons.', 'Para abrir os seus horizontes internacionais.'],
  Portugais: ['A vibrant language, in full expansion.', 'Uma língua vibrante, em plena expansão.'],
  Lingala: ['The language of Kinshasa.', 'A língua de Kinshasa.'],
  Swahili: ['The language of East Africa.', 'A língua da África Oriental.'],
  Espagnol: ['The language of Cervantes.', 'A língua de Cervantes.'],
};
for (const l of [...LANGUAGES.available, ...LANGUAGES.soon]) {
  const [en, pt] = LNAME[l.name];
  add(l.name, en, pt);
  add(l.name.toLowerCase(), en, pt.toLowerCase());   // the page writes "Réserver un essai en anglais": → "in English" / "em inglês"
  add(l.line, ...LLINE[l.name]);
}

/* ------------------------------------------------------------------ approach, FAQ, trial choices, footer */
const AP = {
  titleHtml: ['Ephphatha means “<span class="nw">open up</span>”.', 'Ephphatha significa “<span class="nw">abre-te</span>”.'],
  lead: ['EPHPHATHA is an organisation specialising in mentoring and language support. Our main goal: to make independent language learning easier.',
    'A EPHPHATHA é uma organização especializada em mentoria e acompanhamento linguístico. O nosso principal objetivo: facilitar a aprendizagem autónoma das línguas.'],
  nameHtml: ['Ephphatha is an Aramaic word meaning “<span class="nw">open up</span>”. It says what we hope to spark in every learner: the moment when language stops being a subject and becomes a way of expressing yourself. Our motto echoes it: Be opened.',
    'Ephphatha é uma palavra aramaica que significa “<span class="nw">abre-te</span>”. Diz o que procuramos provocar em cada aprendente: o momento em que a língua deixa de ser uma disciplina para se tornar uma maneira de se exprimir. O nosso lema retoma-o: Be opened.'],
  missionTitle: ['Our mission', 'A nossa missão'],
  missions: [
    [['Remove obstacles', 'Remover obstáculos'], ['Spot what is holding back your learning and help you overcome it.', 'Identificar o que trava a sua aprendizagem e ajudá-lo a superá-lo.']],
    [['Learn by instinct', 'Aprender por instinto'], ['Speed up assimilation by stimulating the acquisition instinct, the one that let us learn our first language as children.', 'Acelerar a assimilação estimulando o instinto de aquisição, aquele que nos permitiu, em crianças, aprender a nossa primeira língua.']],
    [['Develop every individual', 'Desenvolver cada pessoa'], ['Strengthen each learner’s individual skills, at their own pace.', 'Reforçar as competências individuais de cada aprendente, ao seu ritmo.']],
    [['Rely on the right tools', 'Apoiar-se nas ferramentas certas'], ['Promote the use of the technology tools available to learn every day.', 'Promover o uso das ferramentas tecnológicas disponíveis para aprender no dia a dia.']],
  ],
  benefitsTitle: ['What you gain', 'O que ganha com isso'],
  benefits: [
    ['Self-confidence', 'A autoconfiança'],
    ['The freedom to express yourself without fear of mistakes', 'A liberdade de se exprimir sem receio de errar'],
    ['Fluent speech', 'A fluidez do discurso'],
    ['Openness to advice, constructive criticism and corrections', 'A abertura aos conselhos, às críticas construtivas e às correções'],
  ],
};
add(nb(APPROACH.title), ...AP.titleHtml);          // block texts: the key is the French HTML of the element
add(nb(APPROACH.nameText), ...AP.nameHtml);
add(APPROACH.lead, ...AP.lead);
add(APPROACH.missionTitle, ...AP.missionTitle);
APPROACH.missions.forEach((m, i) => { add(m.title, ...AP.missions[i][0]); add(m.text, ...AP.missions[i][1]); });
add(APPROACH.benefitsTitle, ...AP.benefitsTitle);
APPROACH.benefits.forEach((b, i) => add(b, ...AP.benefits[i]));

const FAQ_T = [
  [['How much does individual mentorship cost?', 'Quanto custa a mentoria individual?'],
    ['$450 for one month of support: $50 registration fee and $400 for the programme, payable in two instalments of $200. Payment is finalised once your registration is confirmed.', '450 $ por um mês de acompanhamento: 50 $ de taxa de inscrição e 400 $ de programa, pagáveis em duas prestações de 200 $. O pagamento é finalizado após a confirmação da sua inscrição.']],
  [['How does the free trial work?', 'Como funciona a experiência gratuita?'],
    ['You click “Book a free trial” and leave us your contact details. The team contacts you to arrange a first introductory contact with your mentor.', 'Clica em «Reservar uma experiência gratuita» e deixa-nos os seus contactos. A equipa contacta-o para organizar um primeiro contacto com o seu mentor.']],
  [['Where do the sessions take place?', 'Onde decorrem as sessões?'],
    ['The venue is arranged by your mentor or suggested by you. For companies and groups, training can take place online or in person, at your site.', 'O local é definido pelo seu mentor ou proposto por si. Para as empresas e os grupos, a formação pode decorrer online ou presencialmente, no seu local.']],
  [['Do you support children?', 'Acompanham crianças?'],
    ['Yes. We support adults and children alike. Families, schools and associations can also request training for a group.', 'Sim. Acompanhamos tanto adultos como crianças. As famílias, as escolas e as associações também podem pedir uma formação para um grupo.']],
  [['Which languages can you teach me?', 'Que línguas me podem ensinar?'],
    ['French, English and Portuguese. Lingala, Swahili and Spanish are coming soon.', 'Francês, inglês e português. O lingala, o suaíli e o espanhol chegam em breve.']],
  [['Which payment methods do you accept?', 'Que meios de pagamento aceitam?'],
    ['For companies and groups: bank transfer, mobile money or cash. For individual mentorship, the terms are given to you once your registration is confirmed.', 'Para as empresas e os grupos: transferência bancária, mobile money ou numerário. Para a mentoria individual, as modalidades são-lhe indicadas na confirmação da sua inscrição.']],
];
if (FAQ_T.length !== FAQ.length) throw new Error('i18n: FAQ count differs');
FAQ.forEach((f, i) => { add(f.q, ...FAQ_T[i][0]); add(f.a, ...FAQ_T[i][1]); });

const GOALS = { Professionnel: ['Professional', 'Profissional'], Personnel: ['Personal', 'Pessoal'], Voyage: ['Travel', 'Viagem'], Loisir: ['Leisure', 'Lazer'], Autre: ['Other', 'Outro'] };
const LEVELS = { Débutant: ['Beginner', 'Principiante'], Intermédiaire: ['Intermediate', 'Intermédio'], Avancé: ['Advanced', 'Avançado'] };
const SLOTS = { Matin: ['Morning', 'Manhã'], 'Après-midi': ['Afternoon', 'Tarde'], Soir: ['Evening', 'Noite'] };
for (const [list, map] of [[TRIAL.goals, GOALS], [TRIAL.levels, LEVELS], [TRIAL.slots, SLOTS]]) for (const v of list) add(v, ...map[v]);

add(FOOTER.tagline, 'Mentoring & language support in Kinshasa.', 'Mentoria e acompanhamento linguístico em Kinshasa.');
add(FOOTER.motto, 'Be opened.', 'Be opened.');
add(FOOTER.rights, 'EPHPHATHA: the founder and co-founders. All rights reserved.', 'EPHPHATHA: o fundador e os cofundadores. Todos os direitos reservados.');
add(SITE.city, 'Kinshasa, DR Congo', 'Kinshasa, RD Congo');


const IMG = {
  mentorat: ['A mentor and a learner talk over a laptop in a bright café.', 'Um mentor e um aprendente conversam em torno de um computador portátil, num café luminoso.'],
  entreprises: ['A trainer presents at a whiteboard to participants seated around a table.', 'Um formador apresenta junto a um quadro branco a participantes sentados em redor de uma mesa.'],
  club: ['A group of people sit in a circle and chat in a warm room.', 'Um grupo de pessoas sentadas em círculo conversa numa sala acolhedora.'],
  formations: ['Participants, seen from behind, follow a training session in a bright room.', 'Participantes, vistos de costas, seguem uma formação numa sala clara.'],
  evenements: ['A conference audience follows a speaker in front of a large screen.', 'O público de uma conferência acompanha um orador diante de um grande ecrã.'],
  partenariat: ['A handshake over a table, next to documents and pens.', 'Um aperto de mão sobre uma mesa, ao lado de documentos e canetas.'],
  'hero-mentor': ['A smiling mentor talks with a learner in front of a laptop.', 'Um mentor sorridente conversa com uma aprendente diante de um computador portátil.'],
};
for (const [name, info] of Object.entries(IMG_INFO)) add(info.alt, ...IMG[name]);

/* ------------------------------------------------------------------ page, dialogs, forms (texts written in page.mjs, html.mjs, common.js) */
const UI = [
  // document
  ['EPHPHATHA · Mentorat linguistique à Kinshasa', 'EPHPHATHA · Language mentoring in Kinshasa', 'EPHPHATHA · Mentoria linguística em Kinshasa'],
  ['Mentorat linguistique et formations à Kinshasa : un accompagnement personnalisé pour les adultes comme pour les enfants. Première prise de contact gratuite.',
    'Language mentoring and training in Kinshasa: personalised support for adults and children alike. First contact is free.',
    'Mentoria linguística e formações em Kinshasa: acompanhamento personalizado para adultos e crianças. O primeiro contacto é gratuito.'],
  ['Aller au contenu', 'Skip to content', 'Ir para o conteúdo'],
  // header, menu, footer
  ['Langue', 'Language', 'Idioma'],
  ['ephphatha, haut de page', 'ephphatha, top of page', 'ephphatha, topo da página'],
  ['Navigation principale', 'Main navigation', 'Navegação principal'],
  ['Services', 'Services', 'Serviços'],
  ['Qui sommes-nous', 'About us', 'Quem somos'],
  ['Questions', 'Questions', 'Perguntas'],
  ['Contact', 'Contact', 'Contacto'],
  ['Essai gratuit', 'Free trial', 'Experiência gratuita'],
  ['Ouvrir le menu', 'Open menu', 'Abrir o menu'],
  ['Fermer le menu', 'Close menu', 'Fechar o menu'],
  ['Menu', 'Menu', 'Menu'],
  ['Réserver un essai gratuit', 'Book a free trial', 'Reservar uma experiência gratuita'],
  ['Écrire sur WhatsApp', 'Message us on WhatsApp', 'Escrever no WhatsApp'],
  ['Pages', 'Pages', 'Páginas'],
  ['Fermer', 'Close', 'Fechar'],
  // hero
  ['Apprenez comme un enfant, <span class="nw">exprimez-vous</span> comme un adulte.', 'Learn like a child, express yourself like an adult.', 'Aprenda como uma criança, <span class="nw">exprima-se</span> como um adulto.'],
  ['Mentorat et accompagnement linguistique à Kinshasa, pour les adultes comme pour les enfants.', 'Mentoring and language support in Kinshasa, for adults and children alike.', 'Mentoria e acompanhamento linguístico em Kinshasa, para adultos e crianças.'],
  ['En bref', 'At a glance', 'Em resumo'],
  ['Kinshasa', 'Kinshasa', 'Kinshasa'],
  ['Adultes & enfants', 'Adults & children', 'Adultos e crianças'],
  ['3 langues', '3 languages', '3 línguas'],
  // services
  ['Nos services', 'Our services', 'Os nossos serviços'],
  ['Des solutions pour chaque personne', 'Solutions for every person', 'Soluções para cada pessoa'],
  ['Disponible', 'Available', 'Disponível'],
  ['Bientôt', 'Soon', 'Em breve'],
  ['Voir les 6 services', 'See all 6 services', 'Ver os 6 serviços'],
  ['Réduire la liste', 'Show fewer', 'Reduzir a lista'],
  // about, approach, faq
  ['Qui sommes-nous ?', 'Who are we?', 'Quem somos?'],
  ['Nous aidons chacun à surmonter la peur de l’erreur et à parler avec confiance, grâce à l’instinct d’acquisition.', 'We help everyone overcome the fear of making mistakes and speak with confidence, thanks to the acquisition instinct.', 'Ajudamos cada pessoa a superar o medo de errar e a falar com confiança, graças ao instinto de aquisição.'],
  ['Notre approche', 'Our approach', 'A nossa abordagem'],
  ['Questions fréquentes', 'Frequently asked questions', 'Perguntas frequentes'],
  ['Avant de commencer', 'Before you start', 'Antes de começar'],
  // languages + callback form
  ['Choisir une langue et commencer', 'Choose a language and get started', 'Escolher uma língua e começar'],
  ['Choisissez votre langue', 'Choose your language', 'Escolha a sua língua'],
  ['Langues', 'Languages', 'Línguas'],
  ['Les langues en beige arrivent bientôt.', 'Languages in beige are coming soon.', 'As línguas a bege chegam em breve.'],
  ['Touchez une langue pour en savoir plus : vous pouvez en choisir plusieurs.', 'Tap a language to learn more: you can choose several.', 'Toque numa língua para saber mais: pode escolher várias.'],
  ['Commencer', 'Get started', 'Começar'],
  ['Bientôt disponible : laissez-nous votre contact pour être informé de l’ouverture.', 'Coming soon: leave us your contact details to be told when it opens.', 'Brevemente disponível: deixe-nos o seu contacto para ser informado da abertura.'],
  ['Être informé(e) du lancement', 'Notify me of the launch', 'Ser informado(a) do lançamento'],
  ['Être informé(e)', 'Get notified', 'Ser informado(a)'],
  ['Votre première séance est offerte', 'Your first session is free', 'A sua primeira sessão é gratuita'],
  ['Laissez-nous votre contact : l’équipe vous rappelle pour organiser une première prise de contact gratuite.', 'Leave us your contact details: the team will call you back to arrange a free first introductory contact.', 'Deixe-nos o seu contacto: a equipa liga-lhe para organizar um primeiro contacto gratuito.'],
  ['Nom complet', 'Full name', 'Nome completo'],
  ['Votre nom', 'Your name', 'O seu nome'],
  ['Téléphone ou email', 'Phone or email', 'Telefone ou e-mail'],
  ['Langue(s) souhaitée(s) :', 'Desired language(s):', 'Língua(s) pretendida(s):'],
  ['à préciser', 'to be specified', 'a especificar'],
  ['Être rappelé', 'Request a call', 'Pedir contacto'],
  ['Prototype : la demande est simulée, rien n’est envoyé.', 'Prototype: the request is simulated, nothing is sent.', 'Protótipo: o pedido é simulado, nada é enviado.'],
  ['Parlez-nous de votre objectif, on s’occupe du reste.', 'Tell us about your goal, and we’ll take care of the rest.', 'Conte-nos qual é o seu objetivo e nós tratamos do resto.'],
  ['Langue(s) choisie(s) :', 'Chosen language(s):', 'Língua(s) escolhida(s):'],
  ['Réserver maintenant', 'Book now', 'Reservar agora'],
  ['Ou écrire sur WhatsApp', 'Or message us on WhatsApp', 'Ou escrever no WhatsApp'],
  ['Vous préférez nous écrire ?', 'Prefer to write to us?', 'Prefere escrever-nos?'],
  // service sheet
  ['Tarif du mentorat individuel', 'Individual mentorship fees', 'Preço da mentoria individual'],
  ['Frais d’inscription', 'Registration fee', 'Taxa de inscrição'],
  ['payable en 2 tranches de 200 $', 'payable in 2 instalments of $200', 'pagável em 2 prestações de 200 $'],
  ['Total', 'Total', 'Total'],
  ['50 $', '$50', '50 $'], ['400 $', '$400', '400 $'], ['450 $', '$450', '450 $'],
  ['Ce programme n’est pas encore ouvert. Laissez-nous votre contact : nous vous prévenons dès son lancement.', 'This programme is not open yet. Leave us your contact details and we will let you know as soon as it launches.', 'Este programa ainda não está aberto. Deixe-nos o seu contacto: avisamo-lo assim que for lançado.'],
  ['Poser une question', 'Ask a question', 'Colocar uma questão'],
  // trial dialog
  ['Réservez votre première séance', 'Book your first session', 'Reserve a sua primeira sessão'],
  ['Dites-nous ce que vous cherchez : l’équipe vous recontacte pour organiser une première prise de contact gratuite.', 'Tell us what you are looking for: the team will contact you to arrange a free first introductory contact.', 'Diga-nos o que procura: a equipa contacta-o para organizar um primeiro contacto gratuito.'],
  ['Laissez-nous votre contact : nous vous prévenons dès son ouverture.', 'Leave us your contact details: we will let you know as soon as it opens.', 'Deixe-nos o seu contacto: avisamo-lo assim que abrir.'],
  ['Formation externe', 'External training', 'Formação externa'],
  ['Demandez une proposition', 'Request a proposal', 'Peça uma proposta'],
  ['Laissez-nous votre contact : l’équipe vous recontacte pour construire avec vous un programme adapté à votre organisation.', 'Leave us your contact details: the team will contact you to build a programme tailored to your organisation with you.', 'Deixe-nos o seu contacto: a equipa contacta-o para construir consigo um programa adaptado à sua organização.'],
  ['Votre objectif', 'Your goal', 'O seu objetivo'],
  ['Langue(s) souhaitée(s)', 'Desired language(s)', 'Língua(s) pretendida(s)'],
  ['Objectif principal', 'Main goal', 'Objetivo principal'],
  ['Niveau actuel estimé', 'Estimated current level', 'Nível atual estimado'],
  ['facultatif', 'optional', 'opcional'],
  ['Continuer', 'Continue', 'Continuar'],
  ['Vos coordonnées', 'Your contact details', 'Os seus contactos'],
  ['Téléphone / WhatsApp', 'Phone / WhatsApp', 'Telefone / WhatsApp'],
  ['Adresse e-mail', 'Email address', 'Endereço de e-mail'],
  ['vous@exemple.com', 'you@example.com', 'o.seu@exemplo.com'],
  ['Disponibilités', 'Availability', 'Disponibilidades'],
  ['Retour', 'Back', 'Voltar'],
  ['Envoyer ma demande', 'Send my request', 'Enviar o meu pedido'],
  ['Me prévenir', 'Notify me', 'Avisem-me'],
  ['Envoi simulé…', 'Sending (simulated)…', 'Envio simulado…'],
  ['Choisissez au moins une langue.', 'Choose at least one language.', 'Escolha pelo menos uma língua.'],
  ['Choisissez un objectif.', 'Choose a goal.', 'Escolha um objetivo.'],
  ['Faites un choix.', 'Please make a choice.', 'Faça uma escolha.'],
  // validation messages
  ['Indiquez votre nom (2 caractères minimum).', 'Enter your name (2 characters minimum).', 'Indique o seu nome (mínimo de 2 caracteres).'],
  ['Indiquez un numéro valide, par exemple +243 8xx xxx xxx.', 'Enter a valid number, for example +243 8xx xxx xxx.', 'Indique um número válido, por exemplo +243 8xx xxx xxx.'],
  ['Indiquez un téléphone ou une adresse e-mail.', 'Enter a phone number or an email address.', 'Indique um telefone ou um endereço de e-mail.'],
  ['Ce n’est ni un numéro ni une adresse e-mail valide.', 'This is neither a valid number nor a valid email address.', 'Isto não é um número nem um endereço de e-mail válido.'],
  ['Cette adresse e-mail ne semble pas valide.', 'This email address does not look valid.', 'Este endereço de e-mail não parece válido.'],
  // success block + summary labels
  ['Demande enregistrée', 'Request recorded', 'Pedido registado'],
  ['Merci', 'Thank you', 'Obrigado(a)'],
  ['. Ceci est une simulation :', '. This is a simulation:', '. Isto é uma simulação:'],
  ['aucune donnée n’a été envoyée', 'no data has been sent', 'nenhum dado foi enviado'],
  ['. Sur le site officiel, l’équipe vous recontacterait ensuite.', '. On the official site, the team would then contact you.', '. No site oficial, a equipa contactá-lo-ia depois.'],
  ['. Votre demande a bien été enregistrée :', '. Your request has been recorded:', '. O seu pedido foi registado:'],
  ['l’équipe EPHPHATHA vous recontactera rapidement.', 'the EPHPHATHA team will contact you shortly.', 'a equipa EPHPHATHA entrará em contacto consigo em breve.'],
  ['Poursuivre sur WhatsApp', 'Continue on WhatsApp', 'Continuar no WhatsApp'],
  ['Nouvelle demande', 'New request', 'Novo pedido'],
  ['Sujet', 'Subject', 'Assunto'],
  ['Intérêt', 'Interest', 'Interesse'],
  ['Programme', 'Programme', 'Programa'],
  ['Langue(s)', 'Language(s)', 'Língua(s)'],
  ['Objectif', 'Goal', 'Objetivo'],
  ['Niveau', 'Level', 'Nível'],
  ['Nom', 'Name', 'Nome'],
  ['Téléphone', 'Phone', 'Telefone'],
  ['E-mail', 'Email', 'E-mail'],
  ['ouvre-toi', 'open up', 'abre-te'],
  // WhatsApp messages (the link's text is translated line by line)
  ['Bonjour EPHPHATHA, je souhaite en savoir plus sur vos accompagnements linguistiques.', 'Hello EPHPHATHA, I would like to know more about your language support services.', 'Olá EPHPHATHA, gostaria de saber mais sobre os vossos serviços de acompanhamento linguístico.'],
  ['Bonjour EPHPHATHA, je souhaite être rappelé(e).', 'Hello EPHPHATHA, I would like to be called back.', 'Olá EPHPHATHA, gostaria que me contactassem.'],
  ['Bonjour EPHPHATHA, je souhaite réserver un essai gratuit.', 'Hello EPHPHATHA, I would like to book a free trial.', 'Olá EPHPHATHA, gostaria de reservar uma experiência gratuita.'],
  ['Bonjour EPHPHATHA, je souhaite recevoir une proposition de formation.', 'Hello EPHPHATHA, I would like to receive a training proposal.', 'Olá EPHPHATHA, gostaria de receber uma proposta de formação.'],
  ['vos nouveaux programmes', 'your new programmes', 'os vossos novos programas'],
];
for (const [fr, en, pt] of UI) add(fr, en, pt);

/* ------------------------------------------------------------------ templates for texts the page assembles itself ({1}, {2}) */
add('Étape {1} sur {2}', 'Step {1} of {2}', 'Etapa {1} de {2}');
add('Réserver un essai en {1}', 'Book a trial in {1}', 'Reservar uma experiência em {1}');
add('Bonjour EPHPHATHA, je souhaite en savoir plus sur : {1}.', 'Hello EPHPHATHA, I would like to know more about: {1}.', 'Olá EPHPHATHA, gostaria de saber mais sobre: {1}.');
add('Bonjour EPHPHATHA, je souhaite être informé(e) du lancement ({1}).', 'Hello EPHPHATHA, I would like to be informed of the launch ({1}).', 'Olá EPHPHATHA, gostaria de ser informado(a) do lançamento ({1}).');

export function buildDictionary() {
  return { en: { ...dict.en }, pt: { ...dict.pt } };
}

// Safe to put inside a <script> element.
export const dictionaryScript = () => `window.EPH_DICTIONARY=${JSON.stringify(buildDictionary()).replace(/</g, '\\u003c')};`;
