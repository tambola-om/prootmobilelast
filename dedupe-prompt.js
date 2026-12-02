// dedupe-prompt.js
// Supprime les DOUBLONS du prompt complet (onglet "Prompt complet") pour réduire le nombre de caractères.
// Principe : chaque règle ne retire une ligne QUE si la même information est déjà présente plus haut dans le prompt.
// Rien d'unique n'est supprimé => le résultat vidéo reste identique.
// À charger APRÈS script.js (aucune modification de script.js nécessaire).
// Les onglets Partie 1 / Partie 2 / Consignes ne sont PAS modifiés (ils restent utilisables séparément).

(function () {
    'use strict';

    const SEUIL = (s, n) => s.length > n;

    // Règles : chaque règle reçoit la ligne courante et le texte déjà émis (earlier).
    // Retourne : true = supprimer la ligne | string = remplacer la ligne | false/undefined = garder.
    const RULES = [
        // 1. Bloc "👁️ YEUX 8K" : lignes déjà dites dans "YEUX ULTRA-RÉALISTES 8K AVEC VIE"
        (l, e) => l === "- Vaisseaux sanguins très fins visibles dans le blanc de l'œil" && e.includes(l),
        (l, e) => l === "- Iris hyper détaillés avec motifs complexes (comme une photo macro)" && e.includes("(comme une photo macro médicale)"),
        (l, e) => l === "- Pupilles qui réagissent à la lumière" && e.includes("- Pupilles qui réagissent à la lumière en temps réel"),

        // 2. Partie 2 : CONTINUITÉ VISAGE (déjà dit par "CONTINUITÉ PARFAITE DU VISAGE")
        (l, e) => l.startsWith("CONTINUITÉ VISAGE : identique à la partie 1") && e.includes("CONTINUITÉ PARFAITE DU VISAGE"),

        // 3. Partie 2 : ÉCLAIRAGE en une ligne (déjà détaillé en partie 1)
        (l, e) => l.startsWith("ÉCLAIRAGE CINÉMATOGRAPHIQUE NATUREL :") && SEUIL(l, 45) && e.includes("Éclairage de type Rembrandt"),

        // 4. Partie 2 : RENDU en une ligne (déjà détaillé en partie 1) - sauf variante Na'vi
        (l, e) => l.startsWith("RENDU PHOTOGRAPHIQUE AUTHENTIQUE :") && SEUIL(l, 45) && !l.includes("Na'vi") && e.includes("Grain de film léger"),

        // 5. Partie 2 : règle miroir "PAS DE GESTES AVEC LES MAINS" (déjà énoncée en partie 1)
        (l, e) => {
            const k = "⚠️ MODE MIROIR - RÈGLE ABSOLUE : PAS DE GESTES DE SÉDUCTION AVEC LES MAINS";
            return l.startsWith(k) && e.includes(k);
        },

        // 6. Caméra fixe : déjà dit par "ANGLE DE CAMÉRA ... L'OBJECTIF EST MAINTENANT FIXE"
        (l, e) => {
            if (!l.startsWith("CAMÉRA ET ÉCLAIRAGE :")) return false;
            if (!e.includes("L'OBJECTIF EST MAINTENANT FIXE")) return false;
            return l.replace("caméra statique (angle fixe si mode selfie), ", "");
        }
    ];

    function dedupePrompt(text) {
        if (!text) return '';
        const lines = text.split('\n');
        const out = [];
        for (let i = 0; i < lines.length; i++) {
            let line = lines[i];
            const earlier = out.join('\n');

            let drop = false;
            for (const rule of RULES) {
                const r = rule(line, earlier);
                if (r === true) { drop = true; break; }
                if (typeof r === 'string') { line = r; }
            }
            if (!drop) out.push(line);
        }
        // Titre orphelin : "JEUX DE SÉDUCTION ACCRUS :" resté sans contenu (suite à la règle 5)
        const final = out.filter((l, i) =>
            !(l.trim() === 'JEUX DE SÉDUCTION ACCRUS :' && (out[i + 1] || '').trim().startsWith('JEUX AVEC LA TENUE')));
        return final.join('\n');
    }

    // Branchement : remplace uniquement le prompt "full" (les autres onglets restent intacts)
    function install() {
        if (typeof window.PromptGenerator !== 'function') {
            console.warn('dedupe-prompt.js : PromptGenerator introuvable (charger après script.js)');
            return;
        }
        const original = window.PromptGenerator.prototype.generateFullPrompt;
        if (original.__deduped) return;
        const patched = function () {
            const res = original.apply(this, arguments);
            res.fullOriginal = res.full;
            res.full = dedupePrompt(res.full);
            console.log(`🧹 Doublons supprimés : ${res.fullOriginal.length} → ${res.full.length} caractères (-${res.fullOriginal.length - res.full.length})`);
            return res;
        };
        patched.__deduped = true;
        window.PromptGenerator.prototype.generateFullPrompt = patched;
        console.log('🧹 dedupe-prompt.js actif');
    }

    window.dedupePrompt = dedupePrompt;
    install();
})();
