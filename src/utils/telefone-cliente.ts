import type { Prisma } from "../../generated/prisma/client.js";

export function normalizarTelefoneCliente(telefone: string) {
    const digitos = telefone.replace(/\D/g, "");
    return /^55\d{10,11}$/.test(digitos) ? digitos.slice(2) : digitos;
}

// O bloqueio serializa cadastros simultaneos com o mesmo numero.
// A busca tambem considera telefones antigos salvos com pontuacao ou +55.
export async function telefonePertenceAOutroCliente(
    tx: Prisma.TransactionClient,
    telefone: string,
    clienteId?: number
) {
    const normalizado = normalizarTelefoneCliente(telefone);
    await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${"cadastro-telefone:" + normalizado}))::text`;
    const clientes = await tx.cliente.findMany({ select: { id: true, telefone: true } });
    return clientes.some(cliente => cliente.id !== clienteId && normalizarTelefoneCliente(cliente.telefone) === normalizado);
}
