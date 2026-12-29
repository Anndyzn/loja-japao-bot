type Ponto = { latitude: number; longitude: number };

export function taxaLocal(km: number) {
    if (!Number.isFinite(km) || km < 0 || km > 10) return null;
    return km <= 2 ? 10 : km <= 5 ? 20 : 30;
}

function ponto(lat: unknown, lon: unknown): Ponto | null {
    const latitude = Number(lat), longitude = Number(lon);
    if (typeof lat !== "string" && typeof lat !== "number" || typeof lon !== "string" && typeof lon !== "number") return null;
    if (!String(lat).trim() || !Number.isFinite(latitude) || latitude < -34 || latitude > 6 ||
        !Number.isFinite(longitude) || longitude < -74 || longitude > -34) return null;
    return { latitude, longitude };
}

export function origemFixa(valor: string) {
    if (!valor) return null;
    const partes = valor.split(",");
    const origem = partes.length === 2 && ponto(partes[0], partes[1]);
    if (!origem) throw new Error("FRETE_ORIGEM_COORDENADAS deve conter latitude,longitude em graus decimais.");
    return origem;
}

const cache = new Map<string, { local: Ponto; ate: number }>();
async function localizar(cep: string) {
    if (!/^\d{8}$/.test(cep)) return null;
    const anterior = cache.get(cep);
    if (anterior && anterior.ate > Date.now()) return anterior.local;
    try {
        const resposta = await fetch("https://brasilapi.com.br/api/cep/v2/" + cep, {
            signal: AbortSignal.timeout(5000)
        });
        if (!resposta.ok) return null;
        const dados = await resposta.json();
        if (dados?.cep !== cep) return null;
        const coord = dados.location?.coordinates;
        const local = ponto(coord?.latitude, coord?.longitude);
        if (local) {
            if (cache.size >= 500) cache.delete(cache.keys().next().value!);
            cache.set(cep, { local, ate: Date.now() + 86400000 });
        }
        return local;
    } catch {
        return null;
    }
}

// Distância em linha reta sobre a superfície da Terra (Haversine).
export async function distanciaLocal(origem: Ponto | null, cepOrigem: string, cepDestino: string) {
    const [a, b] = await Promise.all([origem ?? localizar(cepOrigem), localizar(cepDestino)]);
    if (!a || !b) return null;
    const rad = Math.PI / 180;
    const h = Math.sin((a.latitude - b.latitude) * rad / 2) ** 2 +
        Math.cos(a.latitude * rad) * Math.cos(b.latitude * rad) *
        Math.sin((a.longitude - b.longitude) * rad / 2) ** 2;
    return 12742 * Math.asin(Math.sqrt(h));
}
