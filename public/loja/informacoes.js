import { aplicarConfiguracaoPublica } from "./configuracao.js";

const titulo = document.body.querySelector("h1")?.textContent || "Informações";
const configuracao = await aplicarConfiguracaoPublica(titulo);
const email = configuracao.loja?.contatoEmail;
for (const link of document.querySelectorAll("[data-contato-email]")) {
    if (typeof email === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        link.textContent = email;
        link.href = "mailto:" + email;
    } else {
        link.replaceWith(document.createTextNode("contato em configuração antes da publicação"));
    }
}
