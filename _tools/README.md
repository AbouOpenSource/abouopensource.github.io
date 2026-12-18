# Ajouter un cours sur demande

Les cours déjà publiés restent ouverts. Par défaut, chaque nouveau cours dispose de sa propre clé.

1. Depuis la racine du dépôt, crée le dossier voisin `../cours-prives/` sur ton ordinateur. Garde les fichiers privés hors du dépôt et hors de tout site public.
2. Prépare un fichier HTML autonome dans ce dossier. Par exemple, utilise `../cours-prives/mon-cours.html`. Intègre le texte, les images, le CSS et les scripts dans ce fichier. Le contenu déchiffré s’affiche dans un cadre isolé, sans stockage local.
3. Lance `node _tools/publier.mjs mon-cours "Titre du cours"`. Le titre et l’identifiant sont publics. Le fichier `../cours-prives/mon-cours.key` est privé. Sauvegarde-le avec le cours.
4. Vérifie le diff et publie uniquement le catalogue et le fichier chiffré de `courses/reserves/` avec Git. Le nouveau titre apparaît dans le sélecteur. Le lien direct est `courses/acces.html?cours=mon-cours`.
5. Après une demande, envoie manuellement au lecteur le lien et le contenu du fichier .key. Ne place jamais la clé dans une URL ou dans Git.

Pour actualiser le contenu, relance la commande avec le même identifiant. Elle réutilise la clé et change le vecteur d’initialisation. Une clé est commune aux lecteurs du même cours. Un lecteur peut la partager ou copier le cours. La suppression du fichier public ne révoque pas les copies ni les versions historiques.

Le fichier .gitignore limite les ajouts HTML accidentels. Il ne chiffre rien. Ne dépose jamais une source privée dans Git, même temporairement.
