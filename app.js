const seed = [
 {name:"Boutique Faso Élégance",category:"Commerce",city:"Ouagadougou",description:"Vêtements et accessoires pour toutes les occasions."},
 {name:"Menuiserie Wendpanga",category:"Artisanat",city:"Koudougou",description:"Fabrication et réparation de meubles sur commande."},
 {name:"Électricité Services BF",category:"Bâtiment",city:"Ouagadougou",description:"Installation et dépannage électrique à domicile."},
 {name:"Délices du Faso",category:"Alimentation",city:"Bobo-Dioulasso",description:"Plats locaux et commandes pour vos événements."},
 {name:"Coiffure Moderne",category:"Services",city:"Ouagadougou",description:"Coiffure, tresses et soins capillaires."},
 {name:"Atelier Soudure Pro",category:"Artisanat",city:"Banfora",description:"Travaux de soudure et fabrication métallique."}
];
let listings = JSON.parse(localStorage.getItem("cpfListings") || "null") || seed;
let selected = "Tous";
const grid=document.querySelector("#listingGrid"), search=document.querySelector("#searchInput");
function safe(v){return String(v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function render(){
 const q=search.value.trim().toLocaleLowerCase("fr");
 const shown=listings.filter(x=>(selected==="Tous"||x.category===selected)&&[x.name,x.category,x.city,x.description].join(" ").toLocaleLowerCase("fr").includes(q));
 document.querySelector("#resultCount").textContent=shown.length+" résultat(s)";
 document.querySelector("#emptyState").hidden=shown.length>0;
 grid.innerHTML=shown.map(x=>`<article class="listing"><div class="listing-top"><span class="tag">${safe(x.category)}</span><span class="city">${safe(x.city)}</span></div><h3>${safe(x.name)}</h3><p>${safe(x.description)}</p><span class="contact disabled">Contact à activer lors de la mise en ligne</span></article>`).join("");
}
document.querySelectorAll(".category").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll(".category").forEach(x=>x.classList.remove("active"));b.classList.add("active");selected=b.dataset.cat;render()}));
document.querySelector("#searchBtn").addEventListener("click",render);
search.addEventListener("input",render);
const dlg=document.querySelector("#listingDialog");
function open(){dlg.showModal()}
document.querySelector("#openForm").addEventListener("click",open);
document.querySelector("#joinBtn").addEventListener("click",open);
document.querySelector("#closeDialog").addEventListener("click",()=>dlg.close());
document.querySelector("#listingForm").addEventListener("submit",e=>{
 e.preventDefault();const f=new FormData(e.currentTarget);
 const item={name:f.get("name").trim(),category:f.get("category"),city:f.get("city").trim(),description:f.get("description").trim(),phone:f.get("phone").trim()};
 listings.unshift(item);localStorage.setItem("cpfListings",JSON.stringify(listings));e.currentTarget.reset();dlg.close();selected="Tous";document.querySelectorAll(".category").forEach(x=>x.classList.toggle("active",x.dataset.cat==="Tous"));render();
});
if("serviceWorker" in navigator){window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));}
render();
