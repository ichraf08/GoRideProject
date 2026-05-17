# Projet GoRide - Version Finale PFE

Ce dossier contient l'intégralité du projet GoRide (Frontend Angular et Backend Spring Boot).

## Structure du Projet
- **GoRide/** : Code source du Backend (Spring Boot / Maven).
- **angularpfe/** : Code source du Frontend (Angular).
- **GoRide_DB.sql** : (Optionnel) Script d'importation de la base de données.

## Instructions d'installation

### 1. Base de Données
1. Créez une base de données nommée `goride_db` dans MySQL (via phpMyAdmin ou MySQL Workbench).
2. Importez le fichier SQL fourni (s'il est présent) ou laissez Hibernate générer les tables.

### 2. Backend (Spring Boot)
1. Ouvrez le dossier `GoRide` dans votre IDE (IntelliJ IDEA ou VS Code).
2. Configurez le fichier `src/main/resources/application.properties` avec vos accès MySQL.
3. Lancez l'application via `mvn spring-boot:run` ou en exécutant la classe `GoRideApplication`.

### 3. Frontend (Angular)
1. Ouvrez un terminal dans le dossier `angularpfe`.
2. Installez les dépendances :
   ```bash
   npm install
   ```
3. Lancez le serveur de développement :
   ```bash
   ng serve
   ```
4. L'application sera accessible sur `http://localhost:4200`.

---
*Projet réalisé dans le cadre du PFE.*
