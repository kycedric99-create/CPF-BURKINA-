
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";

import {
  getAuth, GoogleAuthProvider, signInWithPopup,
  createUserWithEmailAndPassword, signInWithEmailAndPassword,
  signOut, onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

import {
  getFirestore, collection, addDoc, getDocs,
  query, where, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyD-1UDTCtH6SsdV2KvOah3H6ualk7k95eE",
  authDomain: "cpf-burkina.firebaseapp.com",
  projectId: "cpf-burkina",
  storageBucket: "cpf-burkina.firebasestorage.app",
  messagingSenderId: "671147980219",
  appId: "1:671147980219:web:6240ada85d6a3da6a3c09e",
  measurementId: "G-2TVZ98JC5H"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

let listings = [];
let selected = "Tous";
let currentUser = null;

const grid = document.querySelector("#listingGrid");
const search = document.querySelector("#searchInput");
const dlg = document.querySelector("#listingDialog");

function safe(v) {
  return String(v ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}

function whatsappLink(phone) {
  const number = String(phone || "").replace(/\D/g, "");
  if (!number) return "";

  const international = number.startsWith("226")
    ? number
    : "226" + number;

  return "https://wa.me/" + international;
}

function render() {
  if (!grid || !search) return;

  const term = search.value.trim().toLocaleLowerCase("fr");

  const shown = listings.filter(x =>
    (selected === "Tous" || x.category === selected) &&
    [x.name, x.category, x.city, x.description]
      .join(" ").toLocaleLowerCase("fr").includes(term)
  );

  document.querySelector("#resultCount").textContent =
    shown.length + " résultat(s)";

  document.querySelector("#emptyState").hidden =
    shown.length > 0;

  grid.innerHTML = shown.map(x => {
    const link = whatsappLink(x.phone);

    return `
      <article class="listing">
        <div class="listing-top">
          <span class="tag">${safe(x.category)}</span>
          <span class="city">📍 ${safe(x.city)}</span>
        </div>

        <h3>${safe(x.name)}</h3>
        <p>${safe(x.description)}</p>

        <button class="details-btn" data-id="${safe(x.id)}">
          Voir la fiche professionnelle
        </button>

        ${link ? `
          <a class="contact" href="${safe(link)}"
             target="_blank" rel="noopener">
            Contacter sur WhatsApp
          </a>
        ` : `
          <span class="contact disabled">
            Numéro indisponible
          </span>
        `}
      </article>
    `;
  }).join("");

  grid.querySelectorAll(".details-btn").forEach(button => {
    button.addEventListener("click", () => {
      const item = listings.find(
        x => x.id === button.dataset.id
      );

      if (item) showDetails(item);
    });
  });
}

function showDetails(x) {
  const link = whatsappLink(x.phone);

  const old = document.querySelector("#cpfDetails");
  if (old) old.remove();

  const box = document.createElement("dialog");
  box.id = "cpfDetails";

  box.style.cssText = `
    box-sizing: border-box;
    width: 92vw;
    max-width: 520px;
    max-height: 82vh;
    padding: 0;
    border: none;
    border-radius: 22px;
    overflow: hidden;
    margin: auto;
    background: white;
    overscroll-behavior: contain;
  `;

  box.innerHTML = `
    <div class="details-content"
      style="
        position: relative;
        box-sizing: border-box;
        width: 100%;
        max-height: 82vh;
        overflow-y: auto;
        padding: 48px 20px 24px;
      ">

      <button type="button"
        class="close details-close"
        aria-label="Fermer">×</button>

      <span class="eyebrow green">
        FICHE PROFESSIONNELLE
      </span>

      <h2>${safe(x.name)}</h2>

      <p><b>Métier :</b> ${safe(x.category)}</p>

      <p><b>Ville :</b> ${safe(x.city)}</p>

      <p><b>Description :</b></p>

      <p>${safe(x.description)}</p>

      ${link ? `
        <a class="btn details-whatsapp"
          style="
            display: flex;
            box-sizing: border-box;
            width: 100%;
            min-height: 54px;
            justify-content: center;
            align-items: center;
            text-align: center;
            padding: 14px;
            margin-top: 20px;
            border-radius: 14px;
            text-decoration: none;
            white-space: normal;
          "
          href="${safe(link)}"
          target="_blank"
          rel="noopener">
          Contacter sur WhatsApp
        </a>
      ` : `
        <p>Numéro WhatsApp indisponible.</p>
      `}
    </div>
  `;

  const closeButton = box.querySelector(".details-close");

  closeButton.style.cssText = `
    position: absolute;
    top: 12px;
    right: 12px;
    z-index: 10;
  `;

  document.body.appendChild(box);

  closeButton.onclick = () => {
    box.close();
  };

  box.addEventListener("close", () => {
    box.remove();
  }, { once: true });

  box.showModal();
}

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
    console.error(error);
    listings = [];

    alert(
      "Impossible de charger les annonces. Vérifie Internet."
    );
  }

  render();
}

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
       <button id="cpfLogout" class="btn small">
         Déconnexion
       </button>`
    : `<button id="cpfGoogle" class="btn small">
         Connexion Google
       </button>
       <button id="cpfEmail" class="btn small">
         Connexion e-mail
       </button>`;

  if (currentUser) {
    document.querySelector("#cpfLogout").onclick =
      async () => {
        await signOut(auth);
      };

  } else {
    document.querySelector("#cpfGoogle").onclick =
      async () => {
        try {
          await signInWithPopup(
            auth,
            new GoogleAuthProvider()
          );
        } catch (e) {
          alert(
            "Connexion Google impossible : " + e.message
          );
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
              auth, email.trim(), password
            );
          } else {
            await signInWithEmailAndPassword(
              auth, email.trim(), password
            );
          }
        } catch (e) {
          alert(
            "Problème de connexion : " + e.message
          );
        }
      };
  }
}

document.querySelectorAll(".category").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".category").forEach(x =>
      x.classList.remove("active")
    );

    button.classList.add("active");
    selected = button.dataset.cat;
    render();
  });
});

document.querySelector("#searchBtn")
  .addEventListener("click", render);

search.addEventListener("input", render);

function openForm() {
  if (!currentUser) {
    alert(
      "Connecte-toi d'abord pour publier une annonce."
    );
    return;
  }

  dlg.showModal();
}

document.querySelector("#openForm")
  .addEventListener("click", openForm);

document.querySelector("#joinBtn")
  .addEventListener("click", openForm);

document.querySelector("#closeDialog")
  .addEventListener("click", () => {
    dlg.close();
  });

document.querySelector("#listingForm")
  .addEventListener("submit", async e => {
    e.preventDefault();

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
      description: String(
        f.get("description") || ""
      ).trim(),
      phone: String(f.get("phone") || "").trim(),
      ownerId: currentUser.uid,
      createdAt: serverTimestamp(),
      published: true
    };

    try {
      await addDoc(
        collection(db, "annonces"),
        item
      );

      form.reset();
      dlg.close();

      await loadListings();

      alert("Annonce publiée avec succès !");

    } catch (error) {
      console.error(error);

      alert(
        "Publication impossible : " + error.message
      );
    }
  });

onAuthStateChanged(auth, async user => {
  currentUser = user;
  setupAccountButtons();
  await loadListings();
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("./sw.js")
      .catch(console.error);
  });
                                    }
    
