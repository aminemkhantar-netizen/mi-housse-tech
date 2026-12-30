# Décor des publications

Décor à reprendre pour les prochaines publications Instagram (4:5) : mur terre cuite, grande arche éclairée, sol carrelé.

- `decor-vide.webp` : le fond seul, sans produit ni texte (utilisable dans Canva)
- `exemple.webp` : la première affiche validée
- `scene.py` : la scène 3D ; les produits se changent dans les lignes `prod(...)`, `vol(...)` et `contact(...)`
- `produits/` : photos détourées
- `affiche.html` : logo et textes

## Règle de composition

Les produits se placent à l'intérieur de l'arche : ils ne cachent jamais sa lumière ni sa forme. Pour de grands produits (machines à laver, téléviseurs), mettre `LARGE=1.26` dans `scene.py` et reculer les produits dans la niche (`y` entre 0,3 et 1).

## Refaire une affiche

    pip install bpy==5.1.2        # Python 3.13
    python scene.py 30 24 rendu.png     # essai rapide
    python scene.py 100 40 rendu.png    # rendu final, environ 5 minutes
    node affiche.js                     # écrit affiche.png

Ajouter `vide` à la fin de la commande `scene.py` donne le décor sans produit.

## Version TikTok (9:16)

Le dossier `tiktok/` contient la même scène en 2160 x 3840, avec les produits dans l'arche et les textes hors des zones que TikTok recouvre. Mêmes commandes, à lancer depuis ce dossier.
