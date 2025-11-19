// Variables globales para los gráficos
let chartIntervalo = null;
let chartHipotesis = null;

// Inicialización
document.addEventListener('DOMContentLoaded', function() {
    // Manejo de pestañas
    const tabButtons = document.querySelectorAll('.tab-button');
    tabButtons.forEach(button => {
        button.addEventListener('click', () => {
            const tab = button.dataset.tab;
            cambiarTab(tab);
        });
    });

    // Manejo de cambio de tipo de intervalo
    document.getElementById('tipo-intervalo').addEventListener('change', mostrarFormularioIntervalo);
    document.getElementById('tipo-prueba').addEventListener('change', mostrarFormularioPrueba);

    // Mostrar formulario inicial
    mostrarFormularioIntervalo();
    mostrarFormularioPrueba();
});

function cambiarTab(tab) {
    // Ocultar todas las pestañas
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.remove('active');
    });
    document.querySelectorAll('.tab-button').forEach(btn => {
        btn.classList.remove('active');
    });

    // Mostrar la pestaña seleccionada
    document.getElementById(`${tab}-tab`).classList.add('active');
    document.querySelector(`[data-tab="${tab}"]`).classList.add('active');
}

function mostrarFormularioIntervalo() {
    const tipo = document.getElementById('tipo-intervalo').value;
    
    // Ocultar todos los formularios
    document.getElementById('form-media').style.display = 'none';
    document.getElementById('form-proporcion').style.display = 'none';
    document.getElementById('form-diferencia-medias').style.display = 'none';

    // Mostrar el formulario correspondiente
    if (tipo === 'media') {
        document.getElementById('form-media').style.display = 'block';
    } else if (tipo === 'proporcion') {
        document.getElementById('form-proporcion').style.display = 'block';
    } else if (tipo === 'diferencia-medias') {
        document.getElementById('form-diferencia-medias').style.display = 'block';
    }
}

function mostrarFormularioPrueba() {
    const tipo = document.getElementById('tipo-prueba').value;
    
    // Ocultar todos los formularios
    document.getElementById('form-prueba-media').style.display = 'none';
    document.getElementById('form-prueba-proporcion').style.display = 'none';
    document.getElementById('form-prueba-diferencia').style.display = 'none';

    // Mostrar el formulario correspondiente
    if (tipo === 'media-simple') {
        document.getElementById('form-prueba-media').style.display = 'block';
    } else if (tipo === 'proporcion-simple') {
        document.getElementById('form-prueba-proporcion').style.display = 'block';
    } else if (tipo === 'diferencia-medias-prueba') {
        document.getElementById('form-prueba-diferencia').style.display = 'block';
    }
}

// ========== FUNCIONES DE CÁLCULO ESTADÍSTICO ==========

// Función para obtener el valor z crítico
function obtenerZCritico(nivelConfianza) {
    const alfa = 1 - nivelConfianza;
    const z = {
        0.95: 1.96,
        0.96: 2.054,
        0.97: 2.17,
        0.98: 2.326,
        0.99: 2.576
    };
    return z[nivelConfianza] || 1.96;
}

// Función para obtener el valor t crítico (aproximación)
function obtenerTCritico(nivelConfianza, gradosLibertad) {
    // Tabla t simplificada (valores comunes)
    const tTable = {
        0.95: { 10: 2.228, 20: 2.086, 30: 2.042, 40: 2.021, 50: 2.009, 100: 1.984, 1000: 1.96 },
        0.96: { 10: 2.359, 20: 2.197, 30: 2.147, 40: 2.123, 50: 2.109, 100: 2.081, 1000: 2.054 },
        0.97: { 10: 2.527, 20: 2.336, 30: 2.278, 40: 2.250, 50: 2.233, 100: 2.201, 1000: 2.17 },
        0.98: { 10: 2.764, 20: 2.528, 30: 2.457, 40: 2.423, 50: 2.403, 100: 2.364, 1000: 2.326 },
        0.99: { 10: 3.169, 20: 2.845, 30: 2.750, 40: 2.704, 50: 2.678, 100: 2.626, 1000: 2.576 }
    };
    
    const nivel = tTable[nivelConfianza];
    if (!nivel) {
        // Si no está en la tabla, usar interpolación entre niveles cercanos
        if (nivelConfianza < 0.95) return obtenerTCritico(0.95, gradosLibertad);
        if (nivelConfianza > 0.99) return obtenerTCritico(0.99, gradosLibertad);
        // Interpolación entre niveles
        const niveles = [0.95, 0.96, 0.97, 0.98, 0.99];
        for (let i = 0; i < niveles.length - 1; i++) {
            if (nivelConfianza >= niveles[i] && nivelConfianza <= niveles[i + 1]) {
                const t1 = obtenerTCritico(niveles[i], gradosLibertad);
                const t2 = obtenerTCritico(niveles[i + 1], gradosLibertad);
                return t1 + (t2 - t1) * (nivelConfianza - niveles[i]) / (niveles[i + 1] - niveles[i]);
            }
        }
        return 1.96;
    }
    
    // Interpolación simple
    const keys = Object.keys(nivel).map(Number).sort((a, b) => a - b);
    if (gradosLibertad <= keys[0]) return nivel[keys[0]];
    if (gradosLibertad >= keys[keys.length - 1]) return nivel[keys[keys.length - 1]];
    
    for (let i = 0; i < keys.length - 1; i++) {
        if (gradosLibertad >= keys[i] && gradosLibertad <= keys[i + 1]) {
            // Interpolación lineal
            const t1 = nivel[keys[i]];
            const t2 = nivel[keys[i + 1]];
            return t1 + (t2 - t1) * (gradosLibertad - keys[i]) / (keys[i + 1] - keys[i]);
        }
    }
    
    return nivel[keys[keys.length - 1]];
}

// ========== INTERVALOS DE CONFIANZA ==========

function calcularIntervalo() {
    const tipo = document.getElementById('tipo-intervalo').value;
    let resultado;

    try {
        if (tipo === 'media') {
            resultado = calcularIntervaloMedia();
        } else if (tipo === 'proporcion') {
            resultado = calcularIntervaloProporcion();
        } else if (tipo === 'diferencia-medias') {
            resultado = calcularIntervaloDiferenciaMedias();
        }

        mostrarResultadoIntervalo(resultado);
        graficarIntervalo(resultado);
    } catch (error) {
        alert('Error: ' + error.message);
    }
}

function calcularIntervaloMedia() {
    const media = parseFloat(document.getElementById('media-muestra').value);
    const desviacion = parseFloat(document.getElementById('desviacion-media').value);
    const tamaño = parseInt(document.getElementById('tamaño-muestra-media').value);
    const nivelConfianza = parseFloat(document.getElementById('nivel-confianza').value) / 100;
    const desviacionConocida = document.getElementById('desviacion-conocida').checked;

    if (!media || !desviacion || !tamaño) {
        throw new Error('Por favor complete todos los campos');
    }

    const errorEstandar = desviacion / Math.sqrt(tamaño);
    let margenError;
    let valorCritico;

    if (desviacionConocida || tamaño >= 30) {
        // Usar distribución Z
        valorCritico = obtenerZCritico(nivelConfianza);
        margenError = valorCritico * errorEstandar;
    } else {
        // Usar distribución t
        const gradosLibertad = tamaño - 1;
        valorCritico = obtenerTCritico(nivelConfianza, gradosLibertad);
        margenError = valorCritico * errorEstandar;
    }

    const limiteInferior = media - margenError;
    const limiteSuperior = media + margenError;

    return {
        tipo: 'media',
        media: media,
        limiteInferior: limiteInferior,
        limiteSuperior: limiteSuperior,
        margenError: margenError,
        nivelConfianza: nivelConfianza,
        valorCritico: valorCritico,
        errorEstandar: errorEstandar,
        desviacionConocida: desviacionConocida,
        tamaño: tamaño
    };
}

function calcularIntervaloProporcion() {
    const exitos = parseInt(document.getElementById('exitos').value);
    const tamaño = parseInt(document.getElementById('tamaño-muestra-proporcion').value);
    const nivelConfianza = parseFloat(document.getElementById('nivel-confianza-proporcion').value) / 100;

    if (!exitos || !tamaño) {
        throw new Error('Por favor complete todos los campos');
    }

    if (exitos < 0 || exitos > tamaño) {
        throw new Error('El número de éxitos debe estar entre 0 y el tamaño de la muestra');
    }

    const proporcion = exitos / tamaño;
    const errorEstandar = Math.sqrt((proporcion * (1 - proporcion)) / tamaño);
    const valorCritico = obtenerZCritico(nivelConfianza);
    const margenError = valorCritico * errorEstandar;

    const limiteInferior = Math.max(0, proporcion - margenError);
    const limiteSuperior = Math.min(1, proporcion + margenError);

    return {
        tipo: 'proporcion',
        proporcion: proporcion,
        limiteInferior: limiteInferior,
        limiteSuperior: limiteSuperior,
        margenError: margenError,
        nivelConfianza: nivelConfianza,
        valorCritico: valorCritico,
        errorEstandar: errorEstandar,
        tamaño: tamaño,
        exitos: exitos
    };
}

function calcularIntervaloDiferenciaMedias() {
    const media1 = parseFloat(document.getElementById('media1').value);
    const desviacion1 = parseFloat(document.getElementById('desviacion1').value);
    const tamaño1 = parseInt(document.getElementById('tamaño1').value);
    const media2 = parseFloat(document.getElementById('media2').value);
    const desviacion2 = parseFloat(document.getElementById('desviacion2').value);
    const tamaño2 = parseInt(document.getElementById('tamaño2').value);
    const nivelConfianza = parseFloat(document.getElementById('nivel-confianza-diferencia').value) / 100;

    if (!media1 || !desviacion1 || !tamaño1 || !media2 || !desviacion2 || !tamaño2) {
        throw new Error('Por favor complete todos los campos');
    }

    const diferencia = media1 - media2;
    const errorEstandar1 = desviacion1 / Math.sqrt(tamaño1);
    const errorEstandar2 = desviacion2 / Math.sqrt(tamaño2);
    const errorEstandarDiferencia = Math.sqrt(errorEstandar1 ** 2 + errorEstandar2 ** 2);

    // Usar distribución t (aproximación)
    const gradosLibertad = Math.min(tamaño1 - 1, tamaño2 - 1);
    const valorCritico = obtenerTCritico(nivelConfianza, gradosLibertad);
    const margenError = valorCritico * errorEstandarDiferencia;

    const limiteInferior = diferencia - margenError;
    const limiteSuperior = diferencia + margenError;

    return {
        tipo: 'diferencia',
        diferencia: diferencia,
        limiteInferior: limiteInferior,
        limiteSuperior: limiteSuperior,
        margenError: margenError,
        nivelConfianza: nivelConfianza,
        valorCritico: valorCritico,
        errorEstandar: errorEstandarDiferencia,
        media1: media1,
        media2: media2,
        tamaño1: tamaño1,
        tamaño2: tamaño2
    };
}

function mostrarResultadoIntervalo(resultado) {
    const divResultado = document.getElementById('resultado-intervalo');
    let html = '<h3>Resultado del Intervalo de Confianza</h3>';

    if (resultado.tipo === 'media') {
        html += `<p><strong>Tipo:</strong> Intervalo de confianza para la media poblacional</p>`;
        html += `<p><strong>Media muestral (x̄):</strong> ${resultado.media.toFixed(4)}</p>`;
        html += `<p><strong>Error estándar:</strong> ${resultado.errorEstandar.toFixed(4)}</p>`;
        html += `<p><strong>Valor crítico:</strong> ${resultado.valorCritico.toFixed(4)} ${resultado.desviacionConocida || resultado.tamaño >= 30 ? '(Z)' : '(t)'}</p>`;
        html += `<p><strong>Margen de error:</strong> ${resultado.margenError.toFixed(4)}</p>`;
        html += `<div class="intervalo">Intervalo de Confianza al ${(resultado.nivelConfianza * 100).toFixed(0)}%:<br>`;
        html += `[${resultado.limiteInferior.toFixed(4)}, ${resultado.limiteSuperior.toFixed(4)}]</div>`;
        html += `<p><strong>Interpretación:</strong> Con un ${(resultado.nivelConfianza * 100).toFixed(0)}% de confianza, la media poblacional (μ) se encuentra entre ${resultado.limiteInferior.toFixed(4)} y ${resultado.limiteSuperior.toFixed(4)}.</p>`;
        
        // Mostrar comparación entre Z y t si es relevante
        if (resultado.tamaño < 30) {
            html += `<div style="margin-top: 20px; padding: 15px; background: #f0f8ff; border-radius: 8px; border-left: 4px solid #1e40af;">`;
            html += `<h4 style="color: #1e40af; margin-bottom: 10px;">Comparación: σ Conocida vs Desconocida</h4>`;
            
            // Calcular con Z (σ conocida)
            const valorCriticoZ = obtenerZCritico(resultado.nivelConfianza);
            const margenErrorZ = valorCriticoZ * resultado.errorEstandar;
            const limiteInferiorZ = resultado.media - margenErrorZ;
            const limiteSuperiorZ = resultado.media + margenErrorZ;
            const anchoZ = limiteSuperiorZ - limiteInferiorZ;
            
            // Calcular con t (σ desconocida)
            const gradosLibertad = resultado.tamaño - 1;
            const valorCriticoT = obtenerTCritico(resultado.nivelConfianza, gradosLibertad);
            const margenErrorT = valorCriticoT * resultado.errorEstandar;
            const limiteInferiorT = resultado.media - margenErrorT;
            const limiteSuperiorT = resultado.media + margenErrorT;
            const anchoT = limiteSuperiorT - limiteInferiorT;
            
            const diferenciaAncho = anchoT - anchoZ;
            const porcentajeDiferencia = ((diferenciaAncho / anchoZ) * 100).toFixed(2);
            
            html += `<table style="width: 100%; border-collapse: collapse; margin-top: 10px;">`;
            html += `<tr style="background: #e8f4f8;"><th style="padding: 8px; text-align: left; border: 1px solid #ddd;">Método</th>`;
            html += `<th style="padding: 8px; text-align: left; border: 1px solid #ddd;">Valor Crítico</th>`;
            html += `<th style="padding: 8px; text-align: left; border: 1px solid #ddd;">Margen Error</th>`;
            html += `<th style="padding: 8px; text-align: left; border: 1px solid #ddd;">Intervalo</th>`;
            html += `<th style="padding: 8px; text-align: left; border: 1px solid #ddd;">Ancho</th></tr>`;
            
            html += `<tr><td style="padding: 8px; border: 1px solid #ddd;"><strong>σ Conocida (Z)</strong></td>`;
            html += `<td style="padding: 8px; border: 1px solid #ddd;">${valorCriticoZ.toFixed(4)}</td>`;
            html += `<td style="padding: 8px; border: 1px solid #ddd;">${margenErrorZ.toFixed(4)}</td>`;
            html += `<td style="padding: 8px; border: 1px solid #ddd;">[${limiteInferiorZ.toFixed(4)}, ${limiteSuperiorZ.toFixed(4)}]</td>`;
            html += `<td style="padding: 8px; border: 1px solid #ddd;">${anchoZ.toFixed(4)}</td></tr>`;
            
            html += `<tr style="background: #fff3cd;"><td style="padding: 8px; border: 1px solid #ddd;"><strong>σ Desconocida (t)</strong></td>`;
            html += `<td style="padding: 8px; border: 1px solid #ddd;">${valorCriticoT.toFixed(4)}</td>`;
            html += `<td style="padding: 8px; border: 1px solid #ddd;">${margenErrorT.toFixed(4)}</td>`;
            html += `<td style="padding: 8px; border: 1px solid #ddd;">[${limiteInferiorT.toFixed(4)}, ${limiteSuperiorT.toFixed(4)}]</td>`;
            html += `<td style="padding: 8px; border: 1px solid #ddd;">${anchoT.toFixed(4)}</td></tr>`;
            
            html += `</table>`;
            html += `<p style="margin-top: 10px;"><strong>Diferencia:</strong> El intervalo con t es <strong>${diferenciaAncho.toFixed(4)} unidades más amplio</strong> (${porcentajeDiferencia}% más grande) que con Z.</p>`;
            html += `<p><strong>Explicación:</strong> Cuando σ es desconocida y n < 30, usamos la distribución t que tiene colas más pesadas, requiriendo valores críticos mayores. Esto hace el intervalo más conservador (amplio) para compensar la incertidumbre adicional.</p>`;
            html += `</div>`;
        } else if (!resultado.desviacionConocida) {
            // Para n >= 30, mostrar que ambos son similares
            html += `<div style="margin-top: 20px; padding: 15px; background: #f0f8ff; border-radius: 8px; border-left: 4px solid #1e40af;">`;
            html += `<h4 style="color: #1e40af; margin-bottom: 10px;">Nota sobre n ≥ 30</h4>`;
            html += `<p>Con n = ${resultado.tamaño} ≥ 30, la distribución t se aproxima a la distribución Z. Los resultados serían muy similares en ambos casos.</p>`;
            html += `</div>`;
        }
    } else if (resultado.tipo === 'proporcion') {
        html += `<p><strong>Tipo:</strong> Intervalo de confianza para la proporción poblacional</p>`;
        html += `<p><strong>Proporción muestral (p̂):</strong> ${resultado.proporcion.toFixed(4)}</p>`;
        html += `<p><strong>Éxitos:</strong> ${resultado.exitos} de ${resultado.tamaño}</p>`;
        html += `<p><strong>Error estándar:</strong> ${resultado.errorEstandar.toFixed(4)}</p>`;
        html += `<p><strong>Valor crítico (Z):</strong> ${resultado.valorCritico.toFixed(4)}</p>`;
        html += `<p><strong>Margen de error:</strong> ${resultado.margenError.toFixed(4)}</p>`;
        html += `<div class="intervalo">Intervalo de Confianza al ${(resultado.nivelConfianza * 100).toFixed(0)}%:<br>`;
        html += `[${resultado.limiteInferior.toFixed(4)}, ${resultado.limiteSuperior.toFixed(4)}]</div>`;
        html += `<p><strong>Interpretación:</strong> Con un ${(resultado.nivelConfianza * 100).toFixed(0)}% de confianza, la proporción poblacional (p) se encuentra entre ${resultado.limiteInferior.toFixed(4)} y ${resultado.limiteSuperior.toFixed(4)}.</p>`;
    } else if (resultado.tipo === 'diferencia') {
        html += `<p><strong>Tipo:</strong> Intervalo de confianza para la diferencia de medias</p>`;
        html += `<p><strong>Diferencia muestral (x̄₁ - x̄₂):</strong> ${resultado.diferencia.toFixed(4)}</p>`;
        html += `<p><strong>Error estándar:</strong> ${resultado.errorEstandar.toFixed(4)}</p>`;
        html += `<p><strong>Valor crítico (t):</strong> ${resultado.valorCritico.toFixed(4)}</p>`;
        html += `<p><strong>Margen de error:</strong> ${resultado.margenError.toFixed(4)}</p>`;
        html += `<div class="intervalo">Intervalo de Confianza al ${(resultado.nivelConfianza * 100).toFixed(0)}%:<br>`;
        html += `[${resultado.limiteInferior.toFixed(4)}, ${resultado.limiteSuperior.toFixed(4)}]</div>`;
        html += `<p><strong>Interpretación:</strong> Con un ${(resultado.nivelConfianza * 100).toFixed(0)}% de confianza, la diferencia entre las medias poblacionales (μ₁ - μ₂) se encuentra entre ${resultado.limiteInferior.toFixed(4)} y ${resultado.limiteSuperior.toFixed(4)}.</p>`;
    }

    divResultado.innerHTML = html;
    divResultado.classList.add('show');
}

// ========== PRUEBAS DE HIPÓTESIS ==========

function calcularPruebaHipotesis() {
    const tipo = document.getElementById('tipo-prueba').value;
    let resultado;

    try {
        if (tipo === 'media-simple') {
            resultado = calcularPruebaMedia();
        } else if (tipo === 'proporcion-simple') {
            resultado = calcularPruebaProporcion();
        } else if (tipo === 'diferencia-medias-prueba') {
            resultado = calcularPruebaDiferenciaMedias();
        }

        mostrarResultadoHipotesis(resultado);
        graficarHipotesis(resultado);
    } catch (error) {
        alert('Error: ' + error.message);
    }
}

function calcularPruebaMedia() {
    const operador = document.getElementById('hipotesis-nula').value;
    const valorNulo = parseFloat(document.getElementById('valor-nulo-media').value);
    const media = parseFloat(document.getElementById('media-muestra-prueba').value);
    const desviacion = parseFloat(document.getElementById('desviacion-prueba').value);
    const tamaño = parseInt(document.getElementById('tamaño-muestra-prueba').value);
    const nivelSignificancia = parseFloat(document.getElementById('nivel-significancia').value);
    const desviacionConocida = document.getElementById('desviacion-conocida-prueba').checked;

    if (!valorNulo || !media || !desviacion || !tamaño) {
        throw new Error('Por favor complete todos los campos');
    }

    const errorEstandar = desviacion / Math.sqrt(tamaño);
    const estadisticoPrueba = (media - valorNulo) / errorEstandar;
    
    let valorCritico;
    let pValor;
    let usarZ = desviacionConocida || tamaño >= 30;

    // Determinar valores críticos y p-valor según el tipo de prueba
    if (operador === '=') {
        // Prueba bilateral
        if (usarZ) {
            valorCritico = obtenerZCritico(1 - nivelSignificancia);
            pValor = 2 * (1 - distribucionNormalAcumulada(Math.abs(estadisticoPrueba)));
        } else {
            const gradosLibertad = tamaño - 1;
            valorCritico = obtenerTCritico(1 - nivelSignificancia, gradosLibertad);
            pValor = 2 * (1 - distribucionTStudentAcumulada(Math.abs(estadisticoPrueba), gradosLibertad));
        }
    } else if (operador === '>=') {
        // Prueba unilateral izquierda (H0: μ >= μ0, H1: μ < μ0)
        if (usarZ) {
            valorCritico = -obtenerZCritico(1 - 2 * nivelSignificancia);
            pValor = distribucionNormalAcumulada(estadisticoPrueba);
        } else {
            const gradosLibertad = tamaño - 1;
            valorCritico = -obtenerTCritico(1 - 2 * nivelSignificancia, gradosLibertad);
            pValor = distribucionTStudentAcumulada(estadisticoPrueba, gradosLibertad);
        }
    } else {
        // Prueba unilateral derecha (H0: μ <= μ0, H1: μ > μ0)
        if (usarZ) {
            valorCritico = obtenerZCritico(1 - 2 * nivelSignificancia);
            pValor = 1 - distribucionNormalAcumulada(estadisticoPrueba);
        } else {
            const gradosLibertad = tamaño - 1;
            valorCritico = obtenerTCritico(1 - 2 * nivelSignificancia, gradosLibertad);
            pValor = 1 - distribucionTStudentAcumulada(estadisticoPrueba, gradosLibertad);
        }
    }

    const rechazarH0 = operador === '=' 
        ? Math.abs(estadisticoPrueba) > valorCritico
        : (operador === '>=' ? estadisticoPrueba < valorCritico : estadisticoPrueba > valorCritico);

    return {
        tipo: 'media',
        operador: operador,
        valorNulo: valorNulo,
        media: media,
        estadisticoPrueba: estadisticoPrueba,
        valorCritico: valorCritico,
        pValor: pValor,
        nivelSignificancia: nivelSignificancia,
        rechazarH0: rechazarH0,
        usarZ: usarZ,
        errorEstandar: errorEstandar,
        tamaño: tamaño
    };
}

function calcularPruebaProporcion() {
    const operador = document.getElementById('hipotesis-nula-proporcion').value;
    const valorNulo = parseFloat(document.getElementById('valor-nulo-proporcion').value);
    const exitos = parseInt(document.getElementById('exitos-prueba').value);
    const tamaño = parseInt(document.getElementById('tamaño-muestra-proporcion-prueba').value);
    const nivelSignificancia = parseFloat(document.getElementById('nivel-significancia-proporcion').value);

    if (!valorNulo || !exitos || !tamaño) {
        throw new Error('Por favor complete todos los campos');
    }

    if (valorNulo < 0 || valorNulo > 1) {
        throw new Error('La proporción debe estar entre 0 y 1');
    }

    const proporcion = exitos / tamaño;
    const errorEstandar = Math.sqrt((valorNulo * (1 - valorNulo)) / tamaño);
    const estadisticoPrueba = (proporcion - valorNulo) / errorEstandar;

    let valorCritico;
    let pValor;

    if (operador === '=') {
        valorCritico = obtenerZCritico(1 - nivelSignificancia);
        pValor = 2 * (1 - distribucionNormalAcumulada(Math.abs(estadisticoPrueba)));
    } else if (operador === '>=') {
        valorCritico = -obtenerZCritico(1 - 2 * nivelSignificancia);
        pValor = distribucionNormalAcumulada(estadisticoPrueba);
    } else {
        valorCritico = obtenerZCritico(1 - 2 * nivelSignificancia);
        pValor = 1 - distribucionNormalAcumulada(estadisticoPrueba);
    }

    const rechazarH0 = operador === '=' 
        ? Math.abs(estadisticoPrueba) > valorCritico
        : (operador === '>=' ? estadisticoPrueba < valorCritico : estadisticoPrueba > valorCritico);

    return {
        tipo: 'proporcion',
        operador: operador,
        valorNulo: valorNulo,
        proporcion: proporcion,
        estadisticoPrueba: estadisticoPrueba,
        valorCritico: valorCritico,
        pValor: pValor,
        nivelSignificancia: nivelSignificancia,
        rechazarH0: rechazarH0,
        errorEstandar: errorEstandar,
        tamaño: tamaño,
        exitos: exitos
    };
}

function calcularPruebaDiferenciaMedias() {
    const operador = document.getElementById('hipotesis-nula-diferencia').value;
    const valorNulo = parseFloat(document.getElementById('valor-nulo-diferencia').value);
    const media1 = parseFloat(document.getElementById('media1-prueba').value);
    const desviacion1 = parseFloat(document.getElementById('desviacion1-prueba').value);
    const tamaño1 = parseInt(document.getElementById('tamaño1-prueba').value);
    const media2 = parseFloat(document.getElementById('media2-prueba').value);
    const desviacion2 = parseFloat(document.getElementById('desviacion2-prueba').value);
    const tamaño2 = parseInt(document.getElementById('tamaño2-prueba').value);
    const nivelSignificancia = parseFloat(document.getElementById('nivel-significancia-diferencia').value);

    if (!valorNulo || !media1 || !desviacion1 || !tamaño1 || !media2 || !desviacion2 || !tamaño2) {
        throw new Error('Por favor complete todos los campos');
    }

    const diferencia = media1 - media2;
    const errorEstandar1 = desviacion1 / Math.sqrt(tamaño1);
    const errorEstandar2 = desviacion2 / Math.sqrt(tamaño2);
    const errorEstandarDiferencia = Math.sqrt(errorEstandar1 ** 2 + errorEstandar2 ** 2);
    const estadisticoPrueba = (diferencia - valorNulo) / errorEstandarDiferencia;

    const gradosLibertad = Math.min(tamaño1 - 1, tamaño2 - 1);
    let valorCritico;
    let pValor;

    if (operador === '=') {
        valorCritico = obtenerTCritico(1 - nivelSignificancia, gradosLibertad);
        pValor = 2 * (1 - distribucionTStudentAcumulada(Math.abs(estadisticoPrueba), gradosLibertad));
    } else if (operador === '>=') {
        valorCritico = -obtenerTCritico(1 - 2 * nivelSignificancia, gradosLibertad);
        pValor = distribucionTStudentAcumulada(estadisticoPrueba, gradosLibertad);
    } else {
        valorCritico = obtenerTCritico(1 - 2 * nivelSignificancia, gradosLibertad);
        pValor = 1 - distribucionTStudentAcumulada(estadisticoPrueba, gradosLibertad);
    }

    const rechazarH0 = operador === '=' 
        ? Math.abs(estadisticoPrueba) > valorCritico
        : (operador === '>=' ? estadisticoPrueba < valorCritico : estadisticoPrueba > valorCritico);

    return {
        tipo: 'diferencia',
        operador: operador,
        valorNulo: valorNulo,
        diferencia: diferencia,
        estadisticoPrueba: estadisticoPrueba,
        valorCritico: valorCritico,
        pValor: pValor,
        nivelSignificancia: nivelSignificancia,
        rechazarH0: rechazarH0,
        errorEstandar: errorEstandarDiferencia,
        gradosLibertad: gradosLibertad,
        media1: media1,
        media2: media2
    };
}

function mostrarResultadoHipotesis(resultado) {
    const divResultado = document.getElementById('resultado-hipotesis');
    let html = '<h3>Resultado de la Prueba de Hipótesis</h3>';

    // Mostrar hipótesis
    let h0 = '', h1 = '';
    if (resultado.tipo === 'media') {
        h0 = `H₀: μ ${resultado.operador} ${resultado.valorNulo}`;
        if (resultado.operador === '=') {
            h1 = `Hₐ: μ ≠ ${resultado.valorNulo}`;
        } else if (resultado.operador === '>=') {
            h1 = `Hₐ: μ < ${resultado.valorNulo}`;
        } else {
            h1 = `Hₐ: μ > ${resultado.valorNulo}`;
        }
    } else if (resultado.tipo === 'proporcion') {
        h0 = `H₀: p ${resultado.operador} ${resultado.valorNulo}`;
        if (resultado.operador === '=') {
            h1 = `Hₐ: p ≠ ${resultado.valorNulo}`;
        } else if (resultado.operador === '>=') {
            h1 = `Hₐ: p < ${resultado.valorNulo}`;
        } else {
            h1 = `Hₐ: p > ${resultado.valorNulo}`;
        }
    } else {
        h0 = `H₀: μ₁ - μ₂ ${resultado.operador} ${resultado.valorNulo}`;
        if (resultado.operador === '=') {
            h1 = `Hₐ: μ₁ - μ₂ ≠ ${resultado.valorNulo}`;
        } else if (resultado.operador === '>=') {
            h1 = `Hₐ: μ₁ - μ₂ < ${resultado.valorNulo}`;
        } else {
            h1 = `Hₐ: μ₁ - μ₂ > ${resultado.valorNulo}`;
        }
    }

    html += `<p><strong>${h0}</strong></p>`;
    html += `<p><strong>${h1}</strong></p>`;

    html += `<div class="estadistico">`;
    html += `<p><strong>Estadístico de prueba:</strong> ${resultado.estadisticoPrueba.toFixed(4)} ${resultado.usarZ !== undefined && !resultado.usarZ ? '(t)' : '(Z)'}</p>`;
    html += `<p><strong>Valor crítico:</strong> ${resultado.valorCritico.toFixed(4)}</p>`;
    html += `<p><strong>p-valor:</strong> ${resultado.pValor.toFixed(4)}</p>`;
    html += `<p><strong>Nivel de significancia (α):</strong> ${resultado.nivelSignificancia}</p>`;
    html += `</div>`;

    const haAceptada = resultado.rechazarH0;
    const claseDecision = haAceptada ? 'aceptar-ha' : 'rechazar-ha';
    const decision = haAceptada ? 'Aceptar Hₐ' : 'Rechazar Hₐ';
    const conclusion = haAceptada
        ? 'Los datos aportan evidencia suficiente para aceptar la hipótesis alternativa.'
        : 'Los datos no aportan evidencia suficiente para aceptar la hipótesis alternativa, por lo que se mantiene H₀.';

    html += `<div class="decision ${claseDecision}">`;
    html += `<p><strong>Decisión:</strong> ${decision}</p>`;
    html += `<p><strong>Conclusión:</strong> ${conclusion}</p>`;
    html += `</div>`;

    divResultado.innerHTML = html;
    divResultado.classList.add('show');
}

// ========== FUNCIONES DE DISTRIBUCIÓN ==========

// Aproximación de la función de distribución normal acumulada
function distribucionNormalAcumulada(z) {
    // Aproximación de Abramowitz y Stegun
    const a1 = 0.254829592;
    const a2 = -0.284496736;
    const a3 = 1.421413741;
    const a4 = -1.453152027;
    const a5 = 1.061405429;
    const p = 0.3275911;

    const sign = z < 0 ? -1 : 1;
    z = Math.abs(z) / Math.sqrt(2.0);

    const t = 1.0 / (1.0 + p * z);
    const y = 1.0 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.exp(-z * z);

    return 0.5 * (1.0 + sign * y);
}

// Aproximación de la función de distribución t de Student acumulada
function distribucionTStudentAcumulada(t, gradosLibertad) {
    // Aproximación simple usando la distribución normal cuando gl es grande
    if (gradosLibertad > 30) {
        return distribucionNormalAcumulada(t);
    }
    
    // Aproximación para grados de libertad pequeños
    // Usando aproximación de Cornish-Fisher
    const x = t;
    const df = gradosLibertad;
    
    // Aproximación usando la distribución normal con corrección
    const z = x * Math.sqrt((df - 2) / df);
    let p = distribucionNormalAcumulada(z);
    
    // Corrección para grados de libertad pequeños
    if (df < 30) {
        const correction = (1 + x * x / df) ** (-(df + 1) / 2);
        p = p * (1 + correction / (2 * df));
    }
    
    return Math.max(0, Math.min(1, p));
}

// ========== GRÁFICOS ==========

function graficarIntervalo(resultado) {
    const canvas = document.getElementById('chart-intervalo');
    const container = canvas.parentElement;
    
    if (chartIntervalo) {
        chartIntervalo.destroy();
    }

    let valorCentral, limiteInferior, limiteSuperior, titulo, etiquetaCentral, desviacionEstandar;

    if (resultado.tipo === 'media') {
        titulo = 'Intervalo de Confianza para la Media';
        valorCentral = resultado.media;
        limiteInferior = resultado.limiteInferior;
        limiteSuperior = resultado.limiteSuperior;
        etiquetaCentral = 'Media Muestral';
        desviacionEstandar = resultado.errorEstandar;
    } else if (resultado.tipo === 'proporcion') {
        titulo = 'Intervalo de Confianza para la Proporción';
        valorCentral = resultado.proporcion;
        limiteInferior = resultado.limiteInferior;
        limiteSuperior = resultado.limiteSuperior;
        etiquetaCentral = 'Proporción Muestral';
        desviacionEstandar = resultado.errorEstandar;
    } else {
        titulo = 'Intervalo de Confianza para la Diferencia de Medias';
        valorCentral = resultado.diferencia;
        limiteInferior = resultado.limiteInferior;
        limiteSuperior = resultado.limiteSuperior;
        etiquetaCentral = 'Diferencia';
        desviacionEstandar = resultado.errorEstandar;
    }

    // Calcular desviación estándar aproximada para la curva normal
    // Usamos el margen de error y el valor crítico para estimar sigma
    const margenError = (limiteSuperior - limiteInferior) / 2;
    const valorCritico = resultado.valorCritico;
    const sigma = margenError / valorCritico;

    // Crear puntos para la curva de distribución normal
    const rango = limiteSuperior - limiteInferior;
    const margen = rango * 1.5; // Margen más amplio para ver la curva completa
    const minX = valorCentral - 4 * sigma;
    const maxX = valorCentral + 4 * sigma;
    const puntos = 200; // Más puntos para curva suave
    const step = (maxX - minX) / puntos;

    const labels = [];
    const dataCurvaCompleta = [];
    const dataAreaIntervalo = [];
    const dataColaIzquierda = [];
    const dataColaDerecha = [];
    const dataLineaCentral = [];
    const dataLimiteIzquierdo = [];
    const dataLimiteDerecho = [];

    // Función de densidad de probabilidad normal
    function pdfNormal(x, mu, sigma) {
        return Math.exp(-0.5 * Math.pow((x - mu) / sigma, 2)) / (sigma * Math.sqrt(2 * Math.PI));
    }

    for (let i = 0; i <= puntos; i++) {
        const x = minX + i * step;
        labels.push(x.toFixed(2));
        
        const y = pdfNormal(x, valorCentral, sigma);
        dataCurvaCompleta.push(y);
        
        // Área del intervalo de confianza (sombreada)
        if (x >= limiteInferior && x <= limiteSuperior) {
            dataAreaIntervalo.push(y);
            dataColaIzquierda.push(null);
            dataColaDerecha.push(null);
        } else if (x < limiteInferior) {
            // Cola izquierda (no sombreada)
            dataColaIzquierda.push(y);
            dataAreaIntervalo.push(null);
            dataColaDerecha.push(null);
        } else {
            // Cola derecha (no sombreada)
            dataColaDerecha.push(y);
            dataAreaIntervalo.push(null);
            dataColaIzquierda.push(null);
        }
        
        // Línea vertical central (media)
        if (Math.abs(x - valorCentral) < step / 2) {
            dataLineaCentral.push(y);
        } else {
            dataLineaCentral.push(null);
        }
        
        // Líneas verticales en los límites
        if (Math.abs(x - limiteInferior) < step / 2) {
            dataLimiteIzquierdo.push(y);
        } else {
            dataLimiteIzquierdo.push(null);
        }
        
        if (Math.abs(x - limiteSuperior) < step / 2) {
            dataLimiteDerecho.push(y);
        } else {
            dataLimiteDerecho.push(null);
        }
    }

    chartIntervalo = new Chart(canvas, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'Cola Izquierda',
                    data: dataColaIzquierda,
                    borderColor: 'rgba(128, 128, 128, 0.5)',
                    backgroundColor: 'rgba(255, 255, 255, 1)',
                    borderWidth: 1.5,
                    pointRadius: 0,
                    tension: 0.4,
                    fill: true,
                    order: 1
                },
                {
                    label: 'Cola Derecha',
                    data: dataColaDerecha,
                    borderColor: 'rgba(128, 128, 128, 0.5)',
                    backgroundColor: 'rgba(255, 255, 255, 1)',
                    borderWidth: 1.5,
                    pointRadius: 0,
                    tension: 0.4,
                    fill: true,
                    order: 1
                },
                {
                    label: 'Intervalo de Confianza',
                    data: dataAreaIntervalo,
                    borderColor: 'rgba(30, 64, 175, 0.6)',
                    backgroundColor: 'rgba(30, 64, 175, 0.35)',
                    borderWidth: 0,
                    pointRadius: 0,
                    tension: 0.4,
                    fill: true,
                    order: 2
                },
                {
                    label: 'Distribución Normal',
                    data: dataCurvaCompleta,
                    borderColor: 'rgba(128, 128, 128, 0.6)',
                    backgroundColor: 'transparent',
                    borderWidth: 2,
                    pointRadius: 0,
                    tension: 0.4,
                    fill: false,
                    order: 3
                },
                {
                    label: 'Media',
                    data: dataLineaCentral,
                    borderColor: 'rgba(0, 0, 0, 1)',
                    backgroundColor: 'rgba(0, 0, 0, 1)',
                    borderWidth: 2.5,
                    pointRadius: 0,
                    showLine: true,
                    tension: 0,
                    order: 4
                },
                {
                    label: 'Límite Inferior',
                    data: dataLimiteIzquierdo,
                    borderColor: 'rgba(220, 53, 69, 1)',
                    backgroundColor: 'rgba(220, 53, 69, 1)',
                    borderWidth: 2.5,
                    pointRadius: 0,
                    showLine: true,
                    tension: 0,
                    order: 4
                },
                {
                    label: 'Límite Superior',
                    data: dataLimiteDerecho,
                    borderColor: 'rgba(220, 53, 69, 1)',
                    backgroundColor: 'rgba(220, 53, 69, 1)',
                    borderWidth: 2.5,
                    pointRadius: 0,
                    showLine: true,
                    tension: 0,
                    order: 4
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                title: {
                    display: true,
                    text: titulo,
                    font: {
                        size: 16,
                        weight: 'bold'
                    }
                },
                legend: {
                    display: true,
                    position: 'top',
                    labels: {
                        filter: function(item) {
                            // Ocultar algunas etiquetas para simplificar
                            return item.text !== 'Distribución Normal' && 
                                   item.text !== 'Cola Izquierda' && 
                                   item.text !== 'Cola Derecha';
                        },
                        boxWidth: 15,
                        padding: 10,
                        font: {
                            size: 11
                        }
                    }
                },
                tooltip: {
                    enabled: true,
                    callbacks: {
                        label: function(context) {
                            const x = parseFloat(context.label);
                            if (context.datasetIndex === 4) {
                                return `${etiquetaCentral}: ${valorCentral.toFixed(4)}`;
                            } else if (context.datasetIndex === 5) {
                                return `Límite Inferior: ${limiteInferior.toFixed(4)}`;
                            } else if (context.datasetIndex === 6) {
                                return `Límite Superior: ${limiteSuperior.toFixed(4)}`;
                            } else if (context.datasetIndex === 1) {
                                return `Intervalo: [${limiteInferior.toFixed(4)}, ${limiteSuperior.toFixed(4)}]`;
                            }
                            return '';
                        }
                    }
                }
            },
            scales: {
                x: {
                    title: {
                        display: true,
                        text: 'Valor',
                        font: {
                            size: 12,
                            weight: 'bold'
                        }
                    },
                    grid: {
                        display: true,
                        color: 'rgba(0, 0, 0, 0.08)',
                        lineWidth: 1
                    },
                    ticks: {
                        font: {
                            size: 10
                        }
                    }
                },
                y: {
                    beginAtZero: true,
                    title: {
                        display: true,
                        text: 'Densidad de Probabilidad',
                        font: {
                            size: 12,
                            weight: 'bold'
                        }
                    },
                    grid: {
                        display: true,
                        color: 'rgba(0, 0, 0, 0.08)',
                        lineWidth: 1
                    },
                    ticks: {
                        font: {
                            size: 10
                        }
                    }
                }
            }
        }
    });

    container.classList.add('show');
}

function graficarHipotesis(resultado) {
    const canvas = document.getElementById('chart-hipotesis');
    const container = canvas.parentElement;
    
    if (chartHipotesis) {
        chartHipotesis.destroy();
    }

    // Crear datos para la distribución
    const esZ = resultado.usarZ !== undefined ? resultado.usarZ : true;
    const estadistico = resultado.estadisticoPrueba;
    const critico = resultado.valorCritico;
    
    // Generar puntos para la curva
    const minX = Math.min(estadistico, critico, -4);
    const maxX = Math.max(estadistico, critico, 4);
    const step = (maxX - minX) / 100;
    
    const labels = [];
    const data = [];
    const regionRechazo = [];
    
    for (let x = minX; x <= maxX; x += step) {
        labels.push(x.toFixed(2));
        let y;
        if (esZ) {
            y = Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI);
        } else {
            // Aproximación t de Student
            const df = resultado.gradosLibertad || 30;
            y = Math.pow(1 + x * x / df, -(df + 1) / 2);
        }
        data.push(y);
        
        // Marcar región de rechazo
        let enRegion = false;
        if (resultado.operador === '=') {
            enRegion = Math.abs(x) > Math.abs(critico);
        } else if (resultado.operador === '>=') {
            enRegion = x < critico;
        } else {
            enRegion = x > critico;
        }
        regionRechazo.push(enRegion ? y : null);
    }

    chartHipotesis = new Chart(canvas, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'Distribución',
                    data: data,
                    borderColor: 'rgba(30, 64, 175, 1)',
                    backgroundColor: 'rgba(30, 64, 175, 0.1)',
                    borderWidth: 2,
                    fill: false
                },
                {
                    label: 'Región de Rechazo',
                    data: regionRechazo,
                    borderColor: 'rgba(220, 53, 69, 0.5)',
                    backgroundColor: 'rgba(220, 53, 69, 0.2)',
                    borderWidth: 1,
                    fill: true,
                    pointRadius: 0
                },
                {
                    label: 'Estadístico de Prueba',
                    data: Array(labels.length).fill(null).map((_, i) => {
                        const x = parseFloat(labels[i]);
                        return Math.abs(x - estadistico) < step ? data[i] : null;
                    }),
                    borderColor: 'rgba(5, 150, 105, 1)',
                    backgroundColor: 'rgba(5, 150, 105, 1)',
                    borderWidth: 3,
                    pointRadius: 5,
                    pointHoverRadius: 7
                },
                {
                    label: 'Valor Crítico',
                    data: Array(labels.length).fill(null).map((_, i) => {
                        const x = parseFloat(labels[i]);
                        return Math.abs(x - critico) < step ? data[i] : null;
                    }),
                    borderColor: 'rgba(255, 193, 7, 1)',
                    backgroundColor: 'rgba(255, 193, 7, 1)',
                    borderWidth: 2,
                    pointRadius: 5,
                    pointHoverRadius: 7,
                    borderDash: [5, 5]
                }
            ]
        },
        options: {
            responsive: true,
            plugins: {
                title: {
                    display: true,
                    text: 'Distribución de la Prueba de Hipótesis',
                    font: {
                        size: 16,
                        weight: 'bold'
                    }
                },
                legend: {
                    display: true,
                    position: 'top'
                }
            },
            scales: {
                x: {
                    title: {
                        display: true,
                        text: esZ ? 'Z' : 't'
                    }
                },
                y: {
                    title: {
                        display: true,
                        text: 'Densidad'
                    }
                }
            }
        }
    });

    container.classList.add('show');
}

