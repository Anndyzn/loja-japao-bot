export const categoriasProduto = [
    { valor: "skincare", nome: "Skincare" },
    { valor: "maquiagem", nome: "Maquiagem" },
    { valor: "cuidados_pessoais", nome: "Cuidados pessoais" },
    { valor: "doces_snacks", nome: "Doces e snacks" },
    { valor: "alimentos_bebidas", nome: "Alimentos e bebidas" },
    { valor: "anime_colecionaveis", nome: "Anime e colecionáveis" },
    { valor: "acessorios", nome: "Acessórios" },
    { valor: "outros", nome: "Outros" },
    { valor: "action_figures", nome: "Action figures", legado: true },
    { valor: "eletronicos", nome: "Eletrônicos", legado: true },
    { valor: "comidas_doces", nome: "Comidas e doces", legado: true },
    { valor: "maquiagens_beleza", nome: "Maquiagens e beleza", legado: true },
    { valor: "casa_papelaria", nome: "Casa e papelaria", legado: true },
    { valor: "moda_acessorios", nome: "Moda e acessórios", legado: true }
] as const;

export function validarCategoriaProduto(valor: unknown) {
    if (valor === undefined || valor === null) return undefined;
    if (typeof valor !== "string" || !categoriasProduto.some(categoria => categoria.valor === valor)) {
        return "Selecione uma categoria válida ou Sem categoria";
    }
    return undefined;
}

export function nomeCategoriaProduto(valor: string | null) {
    return categoriasProduto.find(categoria => categoria.valor === valor)?.nome ?? "Sem categoria";
}
