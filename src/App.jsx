import React, { useState, useEffect, useRef } from "react";
import { MapContainer, GeoJSON } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import esGeoJson from "./assets/es_municipios.json";
import "./components/mapStyles.css";
import CursorHint from "./components/CursorHint";

export default function SeterraES() {
  const [showAll, setShowAll] = useState(false);
  const [showModal, setShowModal] = useState(false);
  // Estado do município a ser clicado
  const [municipioAtual, setMunicipioAtual] = useState(null);
  // Objeto que guarda dados de todos os municípios
  const [municipiosData, setMunicipiosData] = useState({});
  // Tooltip de gabarito e piscar
  const [gabarito, setGabarito] = useState(null);
  const [municipioPiscar, setMunicipioPiscar] = useState(null);
  // Erro temporário
  const [erroTemporario, setErroTemporario] = useState(null);
  // Timer
  const [elapsed, setElapsed] = useState(0);
  const startTime = useRef(Date.now());

  // Ref para capturar municípioAtual dentro de setTimeout
  const municipioAtualRef = useRef(municipioAtual);

  useEffect(() => {
    municipioAtualRef.current = municipioAtual;
  }, [municipioAtual]);

  // Inicializa os municípios
  useEffect(() => {
    const nomes = esGeoJson.features
      .map((f) => f.properties.NM_MUN?.trim() || "")
      .filter((n) => n);
    const initialData = {};
    nomes.forEach((nome) => {
      initialData[nome.toLowerCase()] = {
        nome,
        acertos: 0,
        errosSeguidos: 0,
        tentativas: 0, // novo campo
      };
    });
    setMunicipiosData(initialData);
    sortearMunicipio(nomes);
  }, []);

  // Timer
  useEffect(() => {
    const timer = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startTime.current) / 1000));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Sorteia município
  const sortearMunicipio = (lista) => {
    if (!lista || lista.length === 0) {
      setMunicipioAtual(null);
      setShowModal(true);
      return;
    }
    const index = Math.floor(Math.random() * lista.length);
    setMunicipioAtual(lista[index]);
    setGabarito(null);
    setMunicipioPiscar(null);
    setErroTemporario(null);
  };

  // Handle click
  const handleClick = (feature) => {
    const nome = feature.properties.NM_MUN?.trim() || "";
    const nomeKey = nome.toLowerCase();
    const pedido = municipioAtual?.trim() || "";
    const pedidoKey = pedido.toLowerCase();
    if (!pedido) return;

    // Se está em modo "gabarito amarelo", só aceita acerto no municípioPiscar
    if (municipioPiscar) {
      if (nomeKey === municipioPiscar.toLowerCase()) {
        // ACERTO no amarelo
        setMunicipiosData((prev) => {
          const copy = { ...prev };
          copy[nomeKey] = {
            ...copy[nomeKey],
            acertos: copy[nomeKey].acertos + 1,
            errosSeguidos: 0,
            tentativas: (copy[nomeKey].tentativas || 0) + 1,
          };
          return copy;
        });
        setMunicipioPiscar(null);
        setGabarito(null);
        // Sorteia próximo município
        const restantes = Object.values(municipiosData)
          .filter((m) => !m.acertos && m.nome !== nome)
          .map((m) => m.nome);
        sortearMunicipio(restantes.length ? restantes : null);
      } else {
        // Ignora outros cliques enquanto está em modo amarelo
        setErroTemporario(nome);
        setMunicipiosData((prev) => {
          const copy = { ...prev };
          copy[nomeKey] = {
            ...copy[nomeKey],
            tentativas: (copy[nomeKey].tentativas || 0) + 1,
          };
          return copy;
        });
        setTimeout(() => setErroTemporario(null), 1000);
      }
      return;
    }

    if (nomeKey === pedidoKey) {
      // ACERTO normal
      setMunicipiosData((prev) => {
        const copy = { ...prev };
        copy[nomeKey] = {
          ...copy[nomeKey],
          acertos: copy[nomeKey].acertos + 1,
          errosSeguidos: 0,
          tentativas: (copy[nomeKey].tentativas || 0) + 1,
        };
        return copy;
      });
      setMunicipioPiscar(null);
      setGabarito(null);
      // Sorteia próximo município
      const restantes = Object.values(municipiosData)
        .filter((m) => !m.acertos && m.nome !== nome)
        .map((m) => m.nome);
      sortearMunicipio(restantes.length ? restantes : null);
    } else {
      // ERRO
      setErroTemporario(nome);
      setMunicipiosData((prev) => {
        const copy = { ...prev };
        const prevErros = copy[pedidoKey]?.errosSeguidos || 0;
        copy[pedidoKey] = {
          ...copy[pedidoKey],
          errosSeguidos: prevErros + 1,
          tentativas: (copy[pedidoKey].tentativas || 0) + 1,
        };
        return copy;
      });
      setTimeout(() => setErroTemporario(null), 1000);
      // Se 3 erros seguidos no mesmo município, mostra gabarito e pisca
      const errosAtual = municipiosData[pedidoKey]?.errosSeguidos || 0;
      if (errosAtual + 1 >= 3) {
        setMunicipioPiscar(pedido);
        setGabarito(`O município pedido era: ${pedido}`);
      }
    }
  };

  // Define estilo do município
  const style = (feature) => {
    const nome = feature.properties.NM_MUN?.trim() || "";
    const nomeKey = nome.toLowerCase();
    const dados = municipiosData[nomeKey];

    if (dados?.acertos) {
      // Verde mais intenso, vermelho menos saturado
      const tentativas = dados.tentativas || 1;
      const percent = Math.min(1, (tentativas - 1) / 4);
      // Verde intenso para 1, amarelo para 2, vermelho menos saturado para 5+
      const r = Math.round(0 + percent * 180); // 0 a 180
      const g = Math.round(255 - percent * 80); // 255 a 175
      const b = 0;
      return { fillColor: `rgb(${r},${g},${b})`, fillOpacity: 0.85, color: "#222" };
    }

    if (nome === erroTemporario) return { fillColor: "red", fillOpacity: 0.7, color: "black" };

    if (municipioPiscar && nomeKey === municipioPiscar.toLowerCase())
      return {
        fillColor: "yellow",
        fillOpacity: 0.8,
        color: "orange",
        weight: 4,
        dashArray: "6",
        className: "municipio-blink",
      };

    return { fillColor: "gray", fillOpacity: 0.3, color: "black" };
  };

  // Bind tooltip
  const onEachFeature = (feature, layer) => {
    layer.on({ click: () => handleClick(feature) });

    const nome = feature.properties.NM_MUN?.trim() || "";
    const nomeKey = nome.toLowerCase();
    // Tooltip permanente para município piscando
    if (municipioPiscar && nomeKey === municipioPiscar.toLowerCase()) {
      layer.bindTooltip(municipioPiscar, { permanent: true, direction: "center", className: "municipio-tooltip" }).openTooltip();
    }
    // Tooltip branco ao passar o mouse sobre município acertado
    if (municipiosData[nomeKey]?.acertos) {
      layer.bindTooltip(nome, {
        direction: "top",
        className: "municipio-tooltip-acertado"
      });
    }
  };

  const geoKey = `${municipioPiscar || ""}::${erroTemporario || ""}`;

  // Calcula pontuação
  let acertados = Object.values(municipiosData).filter(m => m.acertos);
  acertados = acertados.sort((a, b) => a.nome.localeCompare(b.nome));
  const pontos = acertados.reduce((acc, m) => {
    if (m.tentativas) acc += 100 / m.tentativas;
    return acc;
  }, 0);
  const score = acertados.length ? (pontos / acertados.length).toFixed(1) : "0.0";

  return (
    <>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "100vh", gap: "16px" }}>
        <h2 style={{ textAlign: "center" }}>Clique em: {municipioAtual || "— (acabou)"}</h2>

        <div style={{ display: "flex", flexDirection: "row", alignItems: "flex-start", justifyContent: "center", gap: "32px", width: "100%", maxWidth: "1200px" }}>
          <MapContainer center={[-19.5, -40.7]} zoom={8} style={{ height: "85vh", width: "50vw", maxWidth: "1000px", boxShadow: "0 2px 12px rgba(0,0,0,0.2)", borderRadius: "12px" }}>
            <GeoJSON key={geoKey} data={esGeoJson} style={style} onEachFeature={onEachFeature} />
          </MapContainer>

          <div className="info-box" style={{ position: "relative" }}>
            <p>❌ Erro temporário: <strong>{erroTemporario || ""}</strong></p>
            <div style={{ marginTop: "24px", textAlign: "left", maxHeight: showAll ? "none" : "350px", overflow: "hidden", position: "relative" }}>
              <strong>Municípios acertados:</strong>
              <ul style={{ marginBottom: "8px" }}>
                {(showAll ? acertados : acertados.slice(0, 20)).map((m, idx) => (
                  <li key={idx}>
                    {m.nome} <span style={{ color: '#1E90FF', fontWeight: 'bold' }}>({(100 / m.tentativas).toFixed(0)}%)</span>
                  </li>
                ))}
              </ul>
              {acertados.length > 20 && !showAll && (
                <button
                  style={{
                    background: '#1E90FF',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '6px',
                    padding: '6px 16px',
                    fontSize: '15px',
                    cursor: 'pointer',
                    position: 'absolute',
                    left: 0,
                    bottom: 0,
                    width: '100%'
                  }}
                  onClick={() => setShowAll(true)}
                >Ver mais</button>
              )}
              {acertados.length > 20 && showAll && (
                <button
                  style={{
                    background: '#eee',
                    color: '#333',
                    border: 'none',
                    borderRadius: '6px',
                    padding: '6px 16px',
                    fontSize: '15px',
                    cursor: 'pointer',
                    position: 'absolute',
                    left: 0,
                    bottom: 0,
                    width: '100%'
                  }}
                  onClick={() => setShowAll(false)}
                >Ver menos</button>
              )}
            </div>
            <div
              style={{
                position: "absolute",
                right: "-210px",
                marginTop: "100px",
                top: "0",
                fontWeight: "bold",
                fontSize: "48px",
                color: "#fff",
                textShadow: "0 2px 8px rgba(0,0,0,0.3)"
              }}
            >
              {score}%
            </div>
          </div>

          <div style={{ background: "white", color: "#333", padding: "12px 16px", borderRadius: "10px", boxShadow: "0 2px 8px rgba(0,0,0,0.15)", fontSize: "16px", minWidth: "140px", marginLeft: "16px", textAlign: "center" }}>
            <strong>⏱ Tempo:</strong>
            <div style={{ fontSize: "22px", margin: "8px 0" }}>{elapsed}s</div>
          </div>
        </div>

        <CursorHint text={municipioAtual || ""} />
      </div>

      {showModal && (
        <div style={{
          position: "fixed",
          top: 0,
          left: 0,
          width: "100vw",
          height: "100vh",
          background: "rgba(0,0,0,0.5)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 9999
        }}>
          <div style={{
            background: "#fff",
            borderRadius: "16px",
            padding: "40px 32px",
            boxShadow: "0 4px 24px rgba(0,0,0,0.2)",
            textAlign: "center",
            minWidth: "320px"
          }}>
            <h2>Parabéns, você terminou!</h2>
            <div style={{ fontSize: "22px", margin: "18px 0", fontWeight: "bold", color: "#1E90FF" }}>
              Pontuação final: {score}%
            </div>
            <div style={{ fontSize: "18px", marginBottom: "12px" }}>
              Tempo: <span style={{ color: "#333", fontWeight: "bold" }}>{elapsed}s</span>
            </div>
            <button
              style={{
                marginTop: "18px",
                padding: "10px 24px",
                fontSize: "16px",
                borderRadius: "8px",
                border: "none",
                background: "#1E90FF",
                color: "#fff",
                cursor: "pointer"
              }}
              onClick={() => window.location.reload()}
            >Jogar novamente</button>
          </div>
        </div>
      )}
    </>
  );
}
