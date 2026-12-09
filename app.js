
function showDetails(x) {
  const link = whatsappLink(x.phone);

  const old = document.querySelector("#cpfDetails");
  if (old) old.remove();

  const box = document.createElement("dialog");
  box.id = "cpfDetails";

  box.style.cssText = `
    width: 92vw;
    max-width: 520px;
    max-height: 82vh;
    padding: 0;
    border: none;
    border-radius: 22px;
    overflow: hidden;
    margin: auto;
    background: white;
  `;

  box.innerHTML = `
    <div class="details-content"
      style="
        box-sizing: border-box;
        width: 100%;
        max-height: 82vh;
        overflow-y: auto;
        padding: 24px 20px;
      ">

      <button class="close details-close"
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
            display:flex;
            box-sizing:border-box;
            width:100%;
            min-height:54px;
            justify-content:center;
            align-items:center;
            text-align:center;
            padding:14px;
            margin-top:20px;
            text-decoration:none;
          "
          href="${safe(link)}"
          target="_blank"
          rel="noopener">
          Contacter sur WhatsApp
        </a>
      ` : ""}
    </div>
  `;

  document.body.appendChild(box);

  box.querySelector(".details-close").onclick = () => {
    box.close();
  };

  box.addEventListener("close", () => box.remove(), {
    once: true
  });

  box.showModal();
}
