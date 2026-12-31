import guarulhos from "./ceps-guarulhos.json" with { type: "json" };

// Medianas por CEP do CNEFE 2022 (IBGE). Critérios de agregação no README.
const coordenadas: Record<string, number[]> = guarulhos;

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
    const localIbge = coordenadas[cep];
    if (localIbge) return ponto(localIbge[0], localIbge[1]);
    const anterior = cache.get(cep);
    if (anterior && anterior.ate > Date.now()) return anterior.local;
    try {
        const resposta = await fetch("https://cep.awesomeapi.com.br/json/" + cep, {
            signal: AbortSignal.timeout(5000)
        });
        if (!resposta.ok) return null;
        const dados = await resposta.json();
        if (dados?.cep !== cep || typeof dados.address !== "string" || !dados.address.trim()) return null;
        const local = ponto(dados.lat, dados.lng);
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
    if (!origem && cepOrigem === cepDestino && /^\d{8}$/.test(cepOrigem)) return 0;
    const [a, b] = await Promise.all([origem ?? localizar(cepOrigem), localizar(cepDestino)]);
    if (!a || !b) return null;
    // Um provedor pode devolver o centro da cidade para ruas diferentes.
    if (cepOrigem !== cepDestino && a.latitude === b.latitude && a.longitude === b.longitude) return null;
    const rad = Math.PI / 180;
    const h = Math.sin((a.latitude - b.latitude) * rad / 2) ** 2 +
        Math.cos(a.latitude * rad) * Math.cos(b.latitude * rad) *
        Math.sin((a.longitude - b.longitude) * rad / 2) ** 2;
    return 12742 * Math.asin(Math.sqrt(h));
}
