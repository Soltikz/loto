/** Clé du choix enregistré sur l'appareil. Sans choix, on suit le réglage du téléphone ou de l'ordinateur. */
export const THEME_KEY = "lotoavis:theme";

/** Exécuté dans <head>, avant le premier affichage, pour éviter un éclair clair en mode sombre. */
export const THEME_SCRIPT = `(function(){
var m=window.matchMedia("(prefers-color-scheme: dark)");
function a(){var c;try{c=localStorage.getItem("${THEME_KEY}")}catch(e){}
document.documentElement.dataset.theme=c||(m.matches?"dark":"light")}
a();m.addEventListener("change",a);
})()`;
