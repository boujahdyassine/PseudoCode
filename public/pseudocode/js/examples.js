// ============================================================
// PseudoCode GI1-2 — Exemples Officiels du Cours
// Pr. TAHA Anass — FSAT
// ============================================================

var PseudoCode = PseudoCode || {};

(function () {
    'use strict';

    PseudoCode.EXAMPLES = [
        {
            id: 'somme_deux_nombres',
            title: '1. Somme de Deux Nombres',
            badge: 'Base / E/S',
            description: 'Déclaration de variables, saisie avec Lire, affectation et affichage avec Ecrire.',
            code: `Algorithme SommeDeuxNombres
Variables
    nombre1, nombre2, somme : réels
Début
    Ecrire("Entrer le premier nombre : ")
    Lire(nombre1)
    Ecrire("Entrer le deuxième nombre : ")
    Lire(nombre2)
    somme ← nombre1 + nombre2
    Ecrire("La somme de ", nombre1, " et ", nombre2, " est : ", somme)
Fin`
        },
        {
            id: 'tester_signe',
            title: '2. Tester le Signe d\'un Nombre',
            badge: 'Conditions',
            description: 'Conditions alternatives imbriquées (Si ... alors ... Sinon si ... Sinon ... Finsi).',
            code: `Algorithme TesterSigne
Variables
    n : entier
Début
    Ecrire("Entrez un nombre entier : ")
    Lire(n)
    Si n > 0 alors
        Ecrire(n, " est strictement positif.")
    Sinon si n < 0 alors
        Ecrire(n, " est strictement négatif.")
    Sinon
        Ecrire("Le nombre est nul (égal à zéro).")
    Finsi
Fin`
        },
        {
            id: 'matrice_2d_somme',
            title: '3. Matrice 2D : Remplissage et Somme',
            badge: 'Matrices 2D',
            description: 'Déclaration mat[3, 3], double boucle Pour imbriquée et accès mat[i, j].',
            code: `Algorithme RemplirMatriceEtSomme
Variables
    mat[3, 3], i, j, somme : entier
Début
    somme ← 0
    Pour i ← 0 à 3 faire
        Pour j ← 0 à 3 faire
            Ecrire("Entrez un nombre pour mat[", i, "][", j, "] : ")
            Lire(mat[i, j])
            somme ← somme + mat[i, j]
        FinPour
    FinPour
    Ecrire("La somme de tous les éléments de la matrice est : ", somme)
Fin`
        },
        {
            id: 'tableau_notes_1d',
            title: '4. Tableau des Notes (Vecteur 1D)',
            badge: 'Tableau 1D',
            description: 'Tableau à une dimension notes[5], parcours avec boucle Pour et calcul de moyenne.',
            code: `Algorithme TableauNotes
Variables
    notes[5] : réels
    i : entier
    somme, moyenne : réels
Début
    somme ← 0
    Pour i ← 0 à 5 faire
        Ecrire("Entrez la note de l'étudiant ", i + 1, " : ")
        Lire(notes[i])
        somme ← somme + notes[i]
    FinPour
    moyenne ← somme / 5
    Ecrire("Moyenne de la classe : ", moyenne)
Fin`
        },
        {
            id: 'boucle_tantque',
            title: '5. Boucle TantQue',
            badge: 'Boucles',
            description: 'Itération conditionnelle TantQue ... faire ... FinTantQue.',
            code: `Algorithme CompteurTantQue
Variables
    compteur, maxVal : entier
Début
    compteur ← 1
    Ecrire("Jusqu'à combien voulez-vous compter ? ")
    Lire(maxVal)
    TantQue compteur ≤ maxVal faire
        Ecrire("Compteur = ", compteur, "\n")
        compteur ← compteur + 1
    FinTantQue
    Ecrire("Boucle terminée avec succès !\n")
Fin`
        },
        {
            id: 'selecteur_selon',
            title: '6. Sélecteur Multiple (Selon)',
            badge: 'Sélection',
            description: 'Structure Selon selecteur faire ... branches de cas et clause Sinon.',
            code: `Algorithme MenuOperations
Variables
    choix : entier
    a, b, resultat : réels
Début
    Ecrire("--- Menu Opérations ---\n")
    Ecrire("1 : Addition\n")
    Ecrire("2 : Multiplication\n")
    Ecrire("Votre choix (1 ou 2) : ")
    Lire(choix)
    Ecrire("Entrez a : ")
    Lire(a)
    Ecrire("Entrez b : ")
    Lire(b)
    Selon choix faire
        1 :
            resultat ← a + b
            Ecrire("Résultat addition : ", resultat, "\n")
        2 :
            resultat ← a * b
            Ecrire("Résultat multiplication : ", resultat, "\n")
        Sinon
            Ecrire("Choix non valide !\n")
    FinSelon
Fin`
        },
        {
            id: 'constantes_cercle',
            title: '7. Constantes & Calculs Géométriques',
            badge: 'Constantes',
            description: 'Déclaration Constantes (identificateur ← valeur : type) et formules arithmétiques.',
            code: `Algorithme CalculCercle
Constantes
    PI ← 3.14159 : réel
    FIGURE ← "Cercle" : chaîne
Variables
    rayon, surface, perimetre : réel
Début
    Ecrire("Calcul géométrique pour : ", FIGURE, "\n")
    Ecrire("Entrez le rayon : ")
    Lire(rayon)
    surface ← PI * rayon * rayon
    perimetre ← 2 * PI * rayon
    Ecrire("Surface = ", surface, "\n")
    Ecrire("Périmètre = ", perimetre, "\n")
Fin`
        }
    ];
})();
