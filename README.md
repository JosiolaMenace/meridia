<p align="center">
  <img src="docs/images/meridia-atlas-jeu-geographie.png" alt="Méridia, atlas interactif et jeu de géographie pour Mac et Windows : globe et carte historique de l'Europe en 1914" width="900">
</p>

# Méridia, l'atlas et jeu de géographie pour apprendre les pays du monde

**Méridia est une application gratuite et open source pour Mac et Windows.** Elle aide à apprendre les 197 pays du monde, leurs capitales et leurs drapeaux, avec une carte interactive, des histoires à retenir, des quiz de géographie et des cartes historiques de −500 à aujourd'hui. Elle est en français et fonctionne sans compte ni connexion.

<p align="center">
  <a href="https://github.com/JosiolaMenace/meridia/releases/latest"><b>Télécharger</b></a> ·
  <a href="https://github.com/JosiolaMenace/meridia/releases/download/v1.1.1/meridia-demo.mp4"><b>Vidéo de démo (90 s)</b></a> ·
  <a href="#apprendre-la-géographie-avec-méridia"><b>Fonctions</b></a> ·
  <a href="#questions-fréquentes"><b>Questions</b></a> ·
  <a href="#english"><b>English</b></a>
</p>

<p align="center">
  <a href="https://github.com/JosiolaMenace/meridia/releases/download/v1.1.1/meridia-demo.mp4"><img src="docs/images/meridia-demo-extrait.webp" alt="Extrait animé de Méridia : globe à faire tourner, parcours des Antilles, frontières à travers l'histoire et quiz sur les pays d'Europe" width="900"></a>
  <br><sub>Un extrait. Clique dessus pour télécharger la vidéo complète, avec le son (90 s, 9 Mo).</sub>
</p>

## Apprendre la géographie avec Méridia

### Une carte du monde et une fiche pour chaque pays

Clique sur un pays, sur la carte ou sur le globe : capitale, population, superficie, langues, monnaie, voisins, personnages et dates marquantes. L'onglet Mémoire donne une astuce pour le situer et une autre pour retenir sa capitale.

![Carte du monde interactive avec la fiche de l'Égypte : capitale, population, langues et pays voisins](docs/images/carte-du-monde-fiche-pays.webp)

### Des histoires pour mémoriser les pays

Les 197 pays sont répartis en 28 petites leçons. Dans chacune, une histoire à visualiser relie les pays dans l'ordre où on les croise sur la carte. Histoire, pays, parcours et exercices restent ouverts en permanence. Les révisions reviennent ensuite au moment où tu risques d'oublier (répétition espacée).

![Leçon sur les Grandes Antilles : une histoire mnémotechnique pour retenir Cuba, la Jamaïque, Haïti, la République dominicaine et les Bahamas](docs/images/apprendre-pays-histoire-mnemotechnique.webp)

### Des cartes historiques, de −500 à aujourd'hui

Fais défiler 25 époques et regarde les frontières bouger. Clique sur un empire ou un royaume pour voir quels pays occupent sa place aujourd'hui.

![Carte historique de l'Europe en 1914 : Empire allemand, Autriche-Hongrie, Empire ottoman et Empire russe](docs/images/carte-historique-europe-1914.webp)

### Des quiz de géographie par continent

Pays, capitales, drapeaux, silhouettes, événements, personnages, populations : choisis tes continents, le nombre de questions et un chrono si tu en veux un. Trois défis s'y ajoutent, et des statistiques suivent ta réussite et ta vitesse.

![Quiz de géographie sur les pays d'Europe, avec chrono et explication après une erreur](docs/images/quiz-geographie-europe.webp)

### Les drapeaux du monde et leur histoire

| À travers le temps | À ne pas confondre |
|---|---|
| ![Anciens drapeaux de la France, de la Géorgie et de la Grèce avec leurs dates](docs/images/drapeaux-a-travers-le-temps.webp) | ![Drapeaux qui se ressemblent : Tchad et Roumanie, Indonésie et Monaco, Irlande et Côte d'Ivoire](docs/images/drapeaux-a-ne-pas-confondre.webp) |

### Un guide pour commencer

Au premier lancement, Méri le globe te demande ton nom et un pays que tu aimes, puis te laisse choisir par où commencer. Chaque page propose une courte visite, à revoir quand tu veux.

![Accueil guidé de Méridia : Méri le globe demande de choisir un pays sur la carte](docs/images/accueil-guide-meri.webp)

## Télécharger pour Mac ou Windows

| Ordinateur | Fichier à prendre dans la [dernière version](https://github.com/JosiolaMenace/meridia/releases/latest) |
|---|---|
| Mac avec puce Apple (M1 et suivantes) | `Meridia-…-mac-arm64.dmg` |
| Mac Intel | `Meridia-…-mac-x64.dmg` |
| Windows 10 ou 11 | `Meridia-…-windows-installation.exe` |

L'application n'est pas signée par un compte développeur payant : ton ordinateur affiche donc un avertissement au premier lancement.

- **Mac** : glisse Meridia dans Applications, ouvre-la une fois, puis va dans Réglages Système > Confidentialité et sécurité > « Ouvrir quand même ».
- **Windows** : clique sur « Informations complémentaires », puis « Exécuter quand même ».

> [!NOTE]
> La version pour Mac à puce Apple est testée. Les versions Mac Intel et Windows sont construites mais n'ont pas encore été essayées : [dis-nous](https://github.com/JosiolaMenace/meridia/issues) si quelque chose ne va pas.

## Questions fréquentes

**Méridia est-elle gratuite ?** Oui, sans publicité ni achat intégré, et son code est ouvert.

**Faut-il internet ?** Seulement pour télécharger l'application. Ensuite, tout fonctionne hors ligne.

**Où va ma progression ?** Elle reste sur ton ordinateur. Pour la déplacer : Progrès > Exporter ma progression, puis Importer sur l'autre machine.

**Pourquoi 197 pays ?** Les 193 membres de l'ONU, plus le Vatican, la Palestine, le Kosovo et Taïwan.

**Les cartes historiques sont-elles exactes ?** Avant 1800 surtout, les frontières sont des approximations, et les peuples sans État y sont représentés par des aires.

## Développer

```bash
git clone https://github.com/JosiolaMenace/meridia.git
cd meridia
npm install
npm run dev        # aperçu sur http://localhost:5199
npm test           # tests
npm run dist:mac   # installateurs Mac
npm run dist:win   # installateur Windows
```

Construite avec Electron, React, TypeScript, Vite et D3.

<details>
<summary>Modifier les textes, les cartes ou la vidéo</summary>

Les textes sont dans `content/`, en format simple :

- `pays/` : fiches (accroche, événements, personnages, indices, astuces) ;
- `groupes.txt` : les 28 leçons et leurs histoires ;
- `epoques.txt` et `corrections-epoques.txt` : textes des époques et noms corrigés par date ;
- `anciens-drapeaux.txt`, `pieges.txt` : drapeaux.

`npm run check` vérifie les textes. `npm run data` régénère les cartes historiques à partir des sources du dossier `raw/`, trop lourd pour le dépôt : `raw/hist/` contient les fichiers d'historical-basemaps, `raw/ne/` ceux de Natural Earth. `scripts/affiner.mjs` les recale sur les côtes, puis écrit une version légère (`src/data/epoques/`) et une version fine pour le zoom (`public/epoques-fin/`).

`npm run demo` refait la vidéo de démonstration (serveur `npm run dev` ouvert, ffmpeg installé).

</details>

Une erreur dans une fiche, une frontière ou une date ? [Ouvre un ticket](https://github.com/JosiolaMenace/meridia/issues).

## English

**Méridia is a free, open-source geography game and world atlas for Mac and Windows.** Learn all 197 countries, capitals and flags with an interactive map and globe, memory stories, spaced repetition, geography quizzes by continent, and historical maps from 500 BC to today. It works offline, with no account. The interface is in French only for now.

## Sources et licence

Méridia est publiée sous licence [GPL-3.0](LICENSE), celle des cartes historiques dont elle dérive.

- Frontières actuelles et côtes : [Natural Earth](https://www.naturalearthdata.com), domaine public
- Frontières historiques : [historical-basemaps](https://github.com/aourednik/historical-basemaps) d'A. Ourednik, GPL-3.0, noms traduits et tracés affinés
- Pays : [world-countries](https://github.com/mledoze/countries), ODbL
- Population : [Banque mondiale](https://data.worldbank.org), CC BY 4.0, sauf Vatican et Taïwan (estimations)
- Drapeaux actuels : [flag-icons](https://github.com/lipis/flag-icons), MIT
- Anciens drapeaux : Wikimedia Commons, licences et auteurs dans [credits-drapeaux.json](src/data/credits-drapeaux.json) et dans l'application (Progrès > Sources et crédits)
- Musique de la démo : composée pour Méridia par `demo/musique.mjs`
