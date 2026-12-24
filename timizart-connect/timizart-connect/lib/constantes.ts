const id = (n: number) => `00000000-0000-4000-8000-00000000000${n}`;
export const COMPTES_DEMO = [
  { id: id(1), nom: 'Dyhia', role: 'habitante d’Ibdache' }, { id: id(2), nom: 'Lounis', role: 'admin d’Ibdache' },
  { id: id(3), nom: 'Karim', role: 'diaspora, originaire d’Ibdache' }, { id: id(4), nom: 'Nadia', role: 'en attente de validation' },
  { id: id(5), nom: 'Samir', role: 'admin communal' }, { id: id(6), nom: 'Yanis', role: 'habitant d’un autre village' },
];
export const CATEGORIES_POST = { ACTUALITE: 'Actualité', ANNONCE: 'Annonce', EVENEMENT: 'Événement' } as const;
export const CATEGORIES = { ROUTE: 'Route', ECLAIRAGE: 'Éclairage', EAU: 'Eau', DECHETS: 'Déchets', DEGRADATION: 'Dégradation', AUTRE: 'Autre' } as const;
export const LIENS = { RESIDENT: 'J’y habite', ORIGINAIRE: 'J’en suis originaire', DIASPORA: 'J’en suis originaire et je vis à l’étranger' } as const;
export const MOTIFS = ['Déjà signalé', 'Lieu introuvable', 'Ne concerne pas l’espace public'];
export const DUREES = { '6': '6 heures', '24': '1 jour', '72': '3 jours', '168': '1 semaine' } as const;
export const MESSAGES: Record<string, string> = {
  publie: 'Message publié', signale: 'Signalement reçu, merci !', transmis: 'Signalement validé et transmis à la mairie (envoi simulé)', resolu: 'Signalement résolu',
  refuse: 'Signalement non retenu', alerte: 'Alerte publiée', levee: 'Alerte levée', habitant: 'Demande traitée', modere: 'Contenu traité', abus: 'Contenu signalé à l’admin', demande: 'Demande envoyée à l’admin du village',
  interdit: 'Vous n’avez pas le droit de faire cette action', invalide: 'Vérifiez les champs du formulaire', erreur: 'Une erreur est survenue, réessayez', photo: 'Photo refusée : utilisez une image JPEG de moins de 1,5 Mo',
};
export const ERREURS = ['interdit', 'invalide', 'erreur', 'photo'];
export const quand = (d: Date) => new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Algiers' }).format(new Date(d));
export const reference = (n: number) => `TC-${String(n).padStart(4, '0')}`;
