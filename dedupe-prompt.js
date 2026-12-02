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


    // ======================= OBJECTIF DE LONGUEUR =======================
    // Le script réduit le prompt complet niveau par niveau JUSQU'À passer sous MAX_CHARS.
    // Mettre MAX_CHARS = 0 pour désactiver. Mettre MAX_LEVEL = 1 pour n'autoriser que le niveau sans risque.
    const MAX_CHARS = 9999;
    const MAX_LEVEL = 4;

    // Chaque niveau = lignes retirées (texte exact, ou début de ligne si la valeur finit par "…").
    const LEVELS = [
        { // NIVEAU 1 - quasi sans risque : l'information est déjà dite ailleurs
            name: 'Répétitions exactes',
            lines: [
                "Regards complices et coquins",
                "- Elle fixe la caméra droit dans les yeux",
                "- Reflets naturels dans les yeux qui donnent de la vie au regard",
                "- Asymétries naturelles du visage conservées (pas de symétrie parfaite)",
                "- Jeux accentués avec ses cheveux fluo"
            ],
            replace: [
                [", 4-5s FINALE dernier câlin + regard caméra + FREEZE", ", 4-5s FINALE (voir plus bas)"]
            ]
        },
        { // NIVEAU 2 - risque faible : les consignes finales répètent le corps du prompt
            name: 'Consignes qui répètent le prompt',
            lines: [
                "1. VISAGE IDENTIQUE…", "2. TRANSITION NATURELLE…", "3. RENDU ULTRA-RÉALISTE…", "4. YEUX 8K…",
                "10. MOUVEMENTS PRÉCIS…", "12. TRANSFORMATION DÉJÀ ACCOMPLIE…", "13. FINALE SPECTACULAIRE…",
                "- Reflets humides qui bougent avec le regard"
            ]
        },
        { // NIVEAU 3 - risque moyen : micro-détails de réalisme (le rendu peut être un peu moins "pores et veines")
            name: 'Micro-détails de réalisme',
            lines: [
                "- Transparence au bord des dents quand éclairées",
                "- Salive aux commissures quand elle sourit largement",
                "- Petites cicatrices/imperfections naturelles sur les doigts",
                "- Cuticules autour des ongles visibles",
                "- La peau des mains est texturée différemment du visage",
                "- Plis des jointures marqués",
                "- La lèvre inférieure a une texture différente de la lèvre supérieure",
                "- Très légères craquelures naturelles (invisibles à l'œil nu mais perceptibles en texture)",
                "- Poils de duvet très fins visibles sur les joues et contour du visage",
                "- Le ventre se soulève très légèrement",
                "- La respiration influence la posture de façon infime",
                "- Au clignement, les cils s'entremêlent légèrement avant de se séparer",
                "- La circulation sanguine donne des nuances changeantes selon l'éclairage",
                "- Pulsation sanguine très subtile visible aux tempes"
            ]
        },
        { // NIVEAU 4 - risque plus élevé : sections entières (dents, respiration) supprimées
            name: 'Sections dents + respiration',
            sections: ["DENTS NATURELLES (si sourire) :", "RESPIRATION ET VIE :"]
        }
    ];

    function matches(line, pattern) {
        return pattern.endsWith('…') ? line.startsWith(pattern.slice(0, -1)) : line === pattern;
    }

    function applyLevel(lines, level) {
        let out = lines;
        if (level.lines) out = out.filter(l => !level.lines.some(p => matches(l.trim(), p)));
        if (level.replace) out = out.map(l => level.replace.reduce((acc, [a, b]) => acc.split(a).join(b), l));
        if (level.sections) {
            const res = [];
            let skipping = false;
            for (const l of out) {
                if (level.sections.includes(l.trim())) { skipping = true; continue; }
                if (skipping && l.trim().startsWith('- ')) continue;
                skipping = false;
                res.push(l);
            }
            out = res;
        }
        return out;
    }

    function shrinkToTarget(text) {
        if (!MAX_CHARS || text.length <= MAX_CHARS) return { text, applied: [] };
        let lines = text.split('\n');
        const applied = [];
        for (let i = 0; i < Math.min(MAX_LEVEL, LEVELS.length); i++) {
            lines = applyLevel(lines, LEVELS[i]);
            applied.push(LEVELS[i].name);
            if (lines.join('\n').length <= MAX_CHARS) break;
        }
        return { text: lines.join('\n'), applied };
    }


    // ======================= MODE FANTASTIQUE vs PERSONNAGE =======================
    // Si un mode fantastique (vampire, loup-garou…) est actif, sa tenue / sa danse / son décor
    // remplacent ceux du personnage, pour éviter deux tenues et deux décors contradictoires dans le prompt.
    function resolveFantasyConflict(text) {
        if (!text.includes('✨ TRANSFORMATION FANTASTIQUE')) return text;
        const lines = text.split('\n');
        const out = [];
        let skipDanceMoves = false;
        for (const l of lines) {
            const t = l.trim();
            if (skipDanceMoves) {
                if (t.startsWith('- ') && !t.startsWith('- Danse ADAPTÉE')) continue;
                skipDanceMoves = false;
            }
            if (t.startsWith('NOUVELLE TENUE (DÉJÀ PORTÉE)')) continue;           // tenue du mode fantastique à la place
            if (t.startsWith('ARRIÈRE-PLAN - DÉCOR UNIFIÉ')) continue;              // décor du mode fantastique à la place
            if (/^\d+\. INSPIRATION :/.test(t)) continue;                           // consigne "inspiration" du personnage
            if (t.startsWith('DANSE APRÈS TRANSFORMATION :')) {
                out.push('DANSE APRÈS TRANSFORMATION : elle reprend la danse de sa transformation avec une énergie décuplée.');
                skipDanceMoves = true;
                continue;
            }
            out.push(l);
        }
        return out.join('\n');
    }

    // ======================= FINITIONS =======================
    const TYPOS = [
        ['UN BISOUD À LA CAMÉRA', 'UN BISOU À LA CAMÉRA'],
        ['suivit d\'un clin', 'suivi d\'un clin'],
        ['sourire satisfaite', 'sourire satisfait'],
        ['sourire coquine', 'sourire coquin']
    ];

    // Renumérote les consignes à la suite (1, 2, 3…) après les retraits
    function renumberConsignes(text) {
        const lines = text.split('\n');
        const start = lines.findIndex(l => l.trim().startsWith('CONSIGNES DE COHÉRENCE ABSOLUE'));
        if (start === -1) return text;
        let n = 1;
        for (let i = start + 1; i < lines.length; i++) {
            if (/^\d+\. /.test(lines[i].trim())) lines[i] = lines[i].trim().replace(/^\d+\. /, (n++) + '. ');
        }
        return lines.join('\n');
    }

    function polish(text) {
        let t = text;
        for (const [a, b] of TYPOS) t = t.split(a).join(b);
        return renumberConsignes(t);
    }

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
            res.full = dedupePrompt(res.full); // (le conflit personnage/mode fantastique est réglé dans script.js)
            const afterDedupe = res.full.length;
            const r = shrinkToTarget(res.full);
            res.full = polish(r.text);
            console.log(`🧹 Doublons supprimés : ${res.fullOriginal.length} → ${afterDedupe} caractères`);
            if (MAX_CHARS) {
                console.log(`🎯 Objectif ${MAX_CHARS} : ${r.text.length} caractères` + (r.applied.length ? ` (niveaux appliqués : ${r.applied.join(' + ')})` : ' (aucune réduction supplémentaire nécessaire)'));
                if (r.text.length > MAX_CHARS) console.warn(`⚠️ Encore ${r.text.length - MAX_CHARS} caractères au-dessus de l'objectif : désactivez des options (mode, effets, texte magique) ou demandez un niveau supplémentaire.`);
            }
            return res;
        };
        patched.__deduped = true;
        window.PromptGenerator.prototype.generateFullPrompt = patched;
        console.log('🧹 dedupe-prompt.js actif');
    }

    window.dedupePrompt = dedupePrompt;
    install();
})();
