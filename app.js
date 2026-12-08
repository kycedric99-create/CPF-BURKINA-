
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";

import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

import {
  getFirestore,
  collection,
  addDoc,
  getDocs,
  query,
  where,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// CONFIGURATION FIREBASE
const firebaseConfig = {
  apiKey: "AIzaSyD-1UDTCtH6SsdV2KvOah3H6ualk7k95eE",
  authDomain: "cpf-burkina.firebaseapp.com",
  projectId: "cpf-burkina",
  storageBucket: "cpf-burkina.firebasestorage.app",
  messagingSenderId: "671147980219",
  appId: "1:671147980219:web:6240ada85d6a3da6a3c09e",
  measurementId: "G-2TVZ98JC5H"
};

// INITIALISATION
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

let listings = [];
let selected = "Tous";
let currentUser = null;

const grid = document.querySelector("#listingGrid");
const search = document.querySelector("#searchInput");
const dlg = document.querySelector("#listingDialog");

// PROTECTION DES TEXTES
function safe(v) {
  return String(v ?? "").replace(/[&<>"']/g, c =>
    ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[c])
  );
}

// AFFICHAGE DES ANNONCES
function render() {
  if (!grid || !search) return;

  const q = search.value.trim().toLocaleLowerCase("fr");

  const shown = listings.filter(x =>
    (selected === "Tous" || x.category === selected) &&
    [x.name, x.category, x.city, x.description]
      .join(" ")
      .toLocaleLowerCase("fr")
      .includes(q)
  );

  document.querySelector("#resultCount").textContent =
    shown.length + " résultat(s)";

  document.querySelector("#emptyState").hidden =
    shown.length > 0;

  grid.innerHTML = shown.map(x => `
    <article class="listing">
      <div class="listing-top">
        <span class="tag">${safe(x.category)}</span>
        <span class="city">${safe(x.city)}</span>
      </div>

      <h3>${safe(x.name)}</h3>
      <p>${safe(x.description)}</p>

      <a class="contact"
         href="https://wa.me/${safe(String(x.phone || "").replace(/\D/g, ""))}">
        Contacter sur WhatsApp
      </a>
    </article>
  `).join("");
}

// CHARGEMENT DEPUIS FIREBASE
async function loadListings() {
  try {
    const q = query(
      collection(db, "annonces"),
      where("published", "==", true)
    );

    const result = await getDocs(q);

    listings = result.docs.map(d => ({
      id: d.id,
      ...d.data()
    }));

    listings.sort((a, b) =>
      (b.createdAt?.seconds || 0) -
      (a.createdAt?.seconds || 0)
    );

  } catch (error) {
    console.error("Erreur de chargement :", error);
    listings = [];
    alert("Impossible de charger les annonces. Vérifie ta connexion Internet.");
  }

  render();
}

// BOUTONS DE CONNEXION
function setupAccountButtons() {
  let area = document.querySelector("#cpfAccount");

  if (!area) {
    area = document.createElement("div");
    area.id = "cpfAccount";
    area.style.cssText =
      "padding:12px 5vw;background:#fff;text-align:right;border-bottom:1px solid #eee";

    document.querySelector(".top").after(area);
  }

  area.innerHTML = currentUser
    ? `<span style="font-size:12px;margin-right:10px">
         Connecté : ${safe(currentUser.email || "Google")}
       </span>
       <button id="cpfLogout" class="btn small">Déconnexion</button>`
    : `<button id="cpfGoogle" class="btn small">Connexion Google</button>
       <button id="cpfEmail" class="btn small">Connexion e-mail</button>`;

  if (currentUser) {
    document.querySelector("#cpfLogout").onclick =
      async () => {
        await signOut(auth);
      };

  } else {
    document.querySelector("#cpfGoogle").onclick =
      async () => {
        try {
          await signInWithPopup(auth, new GoogleAuthProvider());
        } catch (e) {
          alert("Connexion Google impossible : " + e.message);
        }
      };

    document.querySelector("#cpfEmail").onclick =
      async () => {
        const mode = prompt(
          "Tape 1 pour créer un compte ou 2 pour te connecter."
        );

        if (mode !== "1" && mode !== "2") return;

        const email = prompt("Ton adresse e-mail :");
        if (!email) return;

        const password = prompt("Ton mot de passe :");
        if (!password) return;

        try {
          if (mode === "1") {
            await createUserWithEmailAndPassword(
              auth,
              email.trim(),
              password
            );
          } else {
            await signInWithEmailAndPassword(
              auth,
              email.trim(),
              password
            );
          }
        } catch (e) {
          alert("Problème de connexion : " + e.message);
        }
      };
  }
}

// FILTRES DES CATÉGORIES
document.querySelectorAll(".category").forEach(b => {
  b.addEventListener("click", () => {
    document.querySelectorAll(".category").forEach(x =>
      x.classList.remove("active")
    );

    b.classList.add("active");
    selected = b.dataset.cat;
    render();
  });
});

// RECHERCHE
document.querySelector("#searchBtn").addEventListener("click", render);
search.addEventListener("input", render);

// OUVERTURE DU FORMULAIRE
function openForm() {
  if (!currentUser) {
    alert("Connecte-toi d'abord pour publier une annonce.");
    return;
  }

  dlg.showModal();
}

document.querySelector("#openForm").addEventListener("click", openForm);
document.querySelector("#joinBtn").addEventListener("click", openForm);

document.querySelector("#closeDialog").addEventListener("click", () => {
  dlg.close();
});

// PUBLICATION D'UNE ANNONCE
document.querySelector("#listingForm").addEventListener("submit", async e => {
  e.preventDefault();

  // IMPORTANT : conserver le formulaire avant les opérations asynchrones
  const form = e.currentTarget;

  if (!currentUser) {
    alert("Connecte-toi avant de publier.");
    return;
  }

  const f = new FormData(form);

  const item = {
    name: String(f.get("name") || "").trim(),
    category: f.get("category"),
    city: String(f.get("city") || "").trim(),
    description: String(f.get("description") || "").trim(),
    phone: String(f.get("phone") || "").trim(),
    ownerId: currentUser.uid,
    createdAt: serverTimestamp(),
    published: true
  };

  try {
    await addDoc(collection(db, "annonces"), item);

    // CORRECTION : utiliser form.reset(), et non e.currentTarget.reset()
    form.reset();

    dlg.close();

    await loadListings();

    alert("Annonce publiée avec succès !");

  } catch (error) {
    console.error("Erreur de publication :", error);

    alert("Publication impossible : " + error.message);
  }
});

// SURVEILLANCE DE LA CONNEXION
onAuthStateChanged(auth, async user => {
  currentUser = user;
  setupAccountButtons();
  await loadListings();
});

// SERVICE WORKER
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js")
      .catch(console.error);
  });
        }
      
