EasyBooking

Application web de gestion des réservations de chambres

Vous créerez une mini-application web qui permettra aux utilisateurs de gérer efficacement les réservations de chambre. Voici les étapes à suivre pour réaliser le devoir. Assurez-vous de lire chaque section attentivement pour comprendre ce qu’on attend de vous.

Aperçu d’EasyBooking

L’application EasyBooking permettra aux utilisateurs d’effectuer les fonctions clés suivantes :

· Créer un compte : les utilisateurs devront s’inscrire pour utiliser l’application.

· Connexion : une fois inscrits, les utilisateurs peuvent se connecter pour accéder à leur compte.

· Voir la liste des chambres disponibles : les utilisateurs peuvent voir quelles chambres sont disponibles à la réservation.

· Réserver une chambre pour un créneau horaire spécifique : les utilisateurs peuvent sélectionner une chambre et la réserver pour l’heure souhaitée.

· Voir leurs réservations : les utilisateurs peuvent consulter la liste de leurs réservations actuelles.

Étapes pour terminer la mission

Créez un compte
Créer un formulaire d’inscription :

· Inclure des champs pour le nom d’utilisateur, l’adresse e-mail et le mot de passe.

· Valider l’entrée pour s’assurer que l’e-mail est dans le format correct et que le mot de passe répond aux exigences de sécurité (par exemple, longueur minimale).

· Ajouter un bouton Envoi : créer un bouton permettant aux utilisateurs de soumettre leurs informations.

· Fournir un retour : après la soumission, afficher un message de réussite si le compte est créé avec succès. En cas d’erreur (par exemple, e-mail déjà utilisé), informer l’utilisateur du problème.

Connexion
Créer un formulaire de connexion :

· Inclure des champs pour l’e-mail et le mot de passe.

Implémenter l’authentification :

· Vérifier les identifiants saisis par rapport aux données utilisateur stockées. Si les identifiants sont corrects, autoriser l’accès à l’application ; sinon, afficher un message d’erreur.

· Gérer les sessions utilisateur : une fois connecté, l’utilisateur conserve sa session jusqu’à sa déconnexion.

Consultez la liste des chambres disponibles
Créer une base de données de chambres :

· Créer une liste ou une base de données des chambres avec des détails tels que le nom de la chambre, la capacité et l’état de disponibilité.

Afficher les chambres :

· Concevoir une interface conviviale pour afficher la liste des chambres disponibles. Utiliser des graphiques ou des cartes pour plus de clarté.

· Ajouter des options de filtre : envisager des filtres (par exemple, par capacité ou équipements) pour aider les utilisateurs à trouver facilement la chambre adaptée.

Réservez une chambre pour un créneau horaire précis
Permettre la sélection d’une chambre :

· Permettre aux utilisateurs de sélectionner une chambre parmi la liste des chambres disponibles.

Fournir la sélection du créneau horaire :

· Offrir aux utilisateurs la possibilité de choisir une date et une heure pour leur réservation.

· Vérifier la disponibilité de la chambre au créneau choisi.

· Demander une confirmation : après avoir sélectionné une chambre et un créneau, demander aux utilisateurs de confirmer leur réservation.

· Mettre à jour le statut de disponibilité de la chambre dans la base de données après confirmation.

Vérifiez leurs réservations
Créer une section Historique des réservations :

· Permettre aux utilisateurs de consulter la liste de leurs réservations passées et à venir.

Inclure des détails importants :

· Afficher le nom de la chambre, la date de réservation et le créneau horaire.

Ajouter une option d’annulation :

· Envisager d’inclure une fonctionnalité permettant aux utilisateurs d’annuler leurs réservations si nécessaire.

Interface utilisateur et API

· Concevoir une interface simple : utiliser une mise en page propre avec une navigation facile. S’assurer que les boutons et les liens sont clairement indiqués.

· Intégration et documentation de l’API : si l’application utilise une API, documenter comment elle interagit avec l’interface, notamment comment les données sont récupérées depuis le serveur et envoyées à celui-ci.

Conclusion

En suivant ces instructions étape par étape, vous pourrez créer une application EasyBooking fonctionnelle qui répond aux exigences définies. N’oubliez pas de tester chaque fonctionnalité en profondeur pour vous assurer que tout fonctionne comme prévu.

Livrables attendus

· Plan de test complet.

· Fiche de tests avec captures d’écran ou exports d’exécution.

· Code des tests automatisés versionné dans Git.

· Rapport de synthèse qualité.

· Lien Git du projet.

Évaluation du projet

L’évaluation portera sur la mise en place des tests unitaires, des tests d’intégration, des tests de performance et des tests de sécurité. Vous devez réaliser au minimum quatre types de tests selon votre choix, avec au moins 10 cas de test par type de test.

Bonne chance !