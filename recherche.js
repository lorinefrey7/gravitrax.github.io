const pagesBoites = [
    { fichier: "Extreme_orange.html", nom: "Starter-set Extreme", couleur: "noir-orange" },
    { fichier: "Obstacle_grün.html", nom: "Starter-set Obstacle", couleur: "blanc-vert" },
    { fichier: "Race_rot.html", nom: "Starter-set Race", couleur: "blanc-rouge" },
    { fichier: "Skytrax_xxl.html", nom: "Action-set Skytrax XXL", couleur: "verte" },
    { fichier: "Extension_interaction.html", nom: "Extension Interaction", couleur: "blanc-argenté" },
    { fichier: "Vertical_quadrat.html", nom: "Starter-set Vertical", couleur: "noir" }
];

const champ = document.getElementById("recherche-piece");
const bouton = document.getElementById("bouton-recherche");
const zone = document.getElementById("resultats-recherche");

function normaliser(texte) {
    return texte.toLocaleLowerCase("de-DE").normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "").trim();
}

function contenu(cellule) {
    if (!cellule) return "";
    const img = cellule.querySelector("img");
    const txt = cellule.innerText.trim();
    if (txt && txt !== "x" && txt !== "...") return txt;
    if (img) return (img.alt || img.getAttribute("src").split("/").pop())
        .replace(/\.[^.]+$/, "").replaceAll("_", " ");
    return txt;
}

async function chargerCatalogue() {
    const pages = await Promise.all(pagesBoites.map(async boite => {
        try {
            const response = await fetch(boite.fichier);
            if (!response.ok) return null;
            const html = await response.text();
            return { boite, doc: new DOMParser().parseFromString(html, "text/html") };
        } catch (e) {
            console.warn("Chargement impossible :", boite.fichier, e);
            return null;
        }
    }));

    const catalogue = [];
    pages.filter(Boolean).forEach(({boite, doc}) => {
        doc.querySelectorAll("tbody tr").forEach(ligne => {
            const td = ligne.querySelectorAll("td");
            if (td.length < 6) return;
            const nom = contenu(td[3]);
            if (!nom || nom === "x" || nom === "...") return;
            let petite = contenu(td[1]);
            if (!petite || petite === "x" || petite === "...") {
                petite = contenu(td[0]);
            }
            catalogue.push({
                nom,
                petite: petite && petite !== "x" && petite !== "..." ? petite : "",
                grande: boite.nom,
                couleur: boite.couleur,
                fichier: boite.fichier
            });
        });
    });
    return catalogue;
}

const catalogue = chargerCatalogue();

function afficher(catalogue, saisie) {
    const terme = normaliser(saisie);
    zone.replaceChildren();
    if (!terme) { zone.classList.remove("visible"); return; }

    const trouves = catalogue.filter(p =>
        normaliser(p.nom).includes(terme) ||
        normaliser(p.grande).includes(terme) ||
        normaliser(p.petite).includes(terme)
    );
    zone.classList.add("visible");

    if (!trouves.length) {
        const msg = document.createElement("div");
        msg.className = "message-recherche";
        msg.textContent = `Aucune pièce trouvée pour « ${saisie} ».`;
        zone.appendChild(msg);
        return;
    }

    trouves.forEach(p => {
        const lien = document.createElement("a");
        lien.className = "resultat-recherche";
        lien.href = p.fichier;
        const titre = document.createElement("strong");
        titre.textContent = p.nom;
        const petite = document.createElement("div");
        petite.textContent = p.petite ? `Petite boîte : ${p.petite}` : "Pas de petite boîte indiquée";
        const grande = document.createElement("div");
        grande.textContent = `Grande boîte : ${p.grande} (${p.couleur})`;
        lien.append(titre, petite, grande);
        zone.appendChild(lien);
    });
}

async function rechercher() {
    afficher(await catalogue, champ.value);
}
champ.addEventListener("input", rechercher);
bouton.addEventListener("click", rechercher);
champ.addEventListener("keydown", e => {
    if (e.key === "Enter") rechercher();
    if (e.key === "Escape") zone.classList.remove("visible");
});
document.addEventListener("click", e => {
    if (!e.target.closest(".recherche")) zone.classList.remove("visible");
});
