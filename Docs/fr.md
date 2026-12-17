# Footpath Link

Cette intégration communautaire non officielle **n’est ni affiliée à Stryd, ni approuvée ou prise en charge par Stryd**.

**Un seul capteur. Stryd Duo n’a pas encore été testé.**

[English](../README.md) · [日本語](ja.md) · [한국어](ko.md) · [Español](es.md) · [Français](fr.md) · [繁體中文](zh-Hant.md) · [简体中文](zh-Hans.md)

[Télécharger pour macOS](https://github.com/FrogHarkness/Footpath-Link/releases/latest/download/Footpath-Link-macOS-universal.zip) · [SHA-256](https://github.com/FrogHarkness/Footpath-Link/releases/latest/download/SHA256SUMS) · [Compiler le code source](../README.md#build-from-source)

Footpath Link est une application Mac indépendante qui permet de revoir en 3D le mouvement du pied après une course. L’analyse locale fonctionne sans compte.

**1.2** · [Appui, fatigue et modèles de chaussures](contact.md) · [14 modèles et 19 préréglages](shoes.md)

La version 1.1 superpose neuf cycles anonymes de coureurs élites. Un tableau distinct présente les mesures de quatre athlètes nommés. [Sources et méthode](comparison.md).

## Premiers pas

1. Utilisez un Mac à puce Apple ou Intel sous macOS 13 ou version ultérieure. Décompressez le ZIP et déplacez l’application dans Applications. Cette version porte une signature ad hoc et n’a pas été notariée par Apple. Si macOS bloque son ouverture, vous pouvez compiler le code source.
2. Choisissez Français en haut à droite, puis **Essayer la démo** pour explorer l’interface avec des données simulées.
3. Après la course, fermez les autres connexions Bluetooth du capteur. Bougez votre capteur près du Mac pour le réveiller. Saisissez son identifiant ANT+, cliquez sur **Lire l’historique** et autorisez l’accès au Bluetooth. L’identifiant sert à reconnaître le capteur. Le transfert passe par Bluetooth Low Energy. Seuls les enregistrements encore présents sont accessibles. L’application n’envoie aucune commande d’effacement.
4. Choisissez **Ouvrir .footdata** pour relire un fichier. **Archives** ouvre le dossier des originaux. Les fichiers `.partial` issus d’un transfert interrompu ne peuvent pas être ouverts.
5. Sélectionnez une période. Faites glisser la trajectoire pour la faire pivoter ou cliquez sur un point du graphique de puissance pour examiner un cycle. Vous pouvez exporter les données en CSV. **Enregistrer le rapport** crée un fichier HTML interactif contenant les échantillons sélectionnés, les horaires et les éventuels conseils. Vérifiez son contenu avant de le partager.

**Associer un CSV** demande un fichier par course avec les colonnes `UTC` (ISO 8601 avec fuseau horaire) et `power_W`, à raison d’une ligne par seconde. Si la dernière ligne indique la distance cumulée `distance_m`, le minimum est de 1 km. L’application recherche un décalage de cinq minutes au maximum dans chaque sens. Une trajectoire estimée à partir d’un seul capteur ne permet pas de comparer les deux pieds.

## Conseils de foulée

Il faut suffisamment d’échantillons à vitesse comparable en début et en fin de séance. Cette fonction est désactivée dans la démo. Sélectionnez un service, ouvrez **Aperçu des statistiques**, puis cliquez sur **Générer des conseils** et confirmez l’envoi.

- **[Codex CLI](https://developers.openai.com/codex/noninteractive/)** utilise la session ChatGPT déjà ouverte sur ce Mac. Vérifiez-la avec `codex login status`.
- **[OpenAI API](https://developers.openai.com/api/docs/quickstart)** vous permet de choisir un modèle accessible à votre compte. Saisissez votre clé dans le champ sécurisé de macOS à chaque demande. L’application ne l’enregistre pas.

Le service choisi reçoit des consignes prédéfinies et un résumé chiffré sans trajectoires brutes, dates ni identifiants. Des frais ou des limites d’utilisation peuvent s’appliquer. Ces conseils sont fournis à titre indicatif après la course.

![Footpath Link · Demo](preview.png)
