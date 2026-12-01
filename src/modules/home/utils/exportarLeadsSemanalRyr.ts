
import type { ILeadsSemana } from '../actions/home.actions';
import type { IListarProyectoResponse } from '@/modules/leads/interfaces/lead.interface';

const PROYECTOS = [
    { id: 1, key: 'origen', label: 'ORIGEN' },
    { id: 2, key: 'lumina', label: 'LUMINA' },
    { id: 3, key: 'central', label: 'CENTRAL' },
    { id: 4, key: 'moratta', label: 'MORATTA' },
    { id: 5, key: 'cascanueces', label: 'CASCANUECES' },
    { id: 6, key: 'sienna', label: 'SIENNA' },
    { id: 7, key: 'todos', label: 'TODOS' },
    { id: 8, key: 'eleva', label: 'ELEVA' },
    { id: 9, key: 'innova', label: 'INNOVA' },
    { id: 10, key: 'vivalia', label: 'VIVALIA' },
] as const;

type ProyectoKey = typeof PROYECTOS[number]['key'];
type ProyectoExcel = {
    id: number;
    nombre: string;
    key: ProyectoKey;
};
const MESES = [
    'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
    'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];

const partes = (f: string) => {
    const [y, m, d] = f.split('-').map(Number);
    return { y, m, d };
};

const dd = (n: number) => String(n).padStart(2, '0');

const tituloSemana = (ini: string, fin: string) => {
    const a = partes(ini);
    const b = partes(fin);

    return a.m === b.m
        ? `Semana: Del ${dd(a.d)} al ${dd(b.d)} de ${MESES[a.m - 1]}`
        : `Semana: Del ${dd(a.d)} de ${MESES[a.m - 1]} al ${dd(b.d)} de ${MESES[b.m - 1]}`;
};

export const exportarLeadsSemanalRyr = async (
    semanas: ILeadsSemana[],
    nombreArchivo: string,
    proyectosSeleccionados: IListarProyectoResponse[] = [],
) => {
    const ExcelJS = (await import('exceljs')).default;

    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('RYR', {
        views: [{ showGridLines: false }],
    });

    // Relación por ID: incluye TODOS (id 7).
 const proyectosBase: IListarProyectoResponse[] =
    proyectosSeleccionados.length > 0
        ? proyectosSeleccionados
        : PROYECTOS.map(p => ({
            id_proyecto: p.id,
            nombre: p.label,
        }));

const proyectosExcel: ProyectoExcel[] = proyectosBase.flatMap(
    (proyecto): ProyectoExcel[] => {
        const configuracion = PROYECTOS.find(
            p => p.id === Number(proyecto.id_proyecto),
        );

        if (!configuracion) {
            return [];
        }

        return [{
            id: Number(configuracion.id),
            nombre: proyecto.nombre,
            key: configuracion.key,
        }];
    },
);

    const cantidadProyectos = proyectosExcel.length;

    const colIni = 2;
    const colFin = colIni + cantidadProyectos + 1;

    ws.getColumn(1).width = 3;
    ws.getColumn(colIni).width = 22;

    for (let c = colIni + 1; c <= colFin; c++) {
        ws.getColumn(c).width = 13;
    }

    ws.getColumn(colFin).width = 16;

    const borde = {
        top: { style: 'thin' as const },
        left: { style: 'thin' as const },
        bottom: { style: 'thin' as const },
        right: { style: 'thin' as const },
    };

    let fila = 2;

    for (const semana of semanas) {
        // Título de semana
        ws.mergeCells(fila, colIni, fila, colFin);

        const titulo = ws.getCell(fila, colIni);

        titulo.value = tituloSemana(
            semana.semana_inicio,
            semana.semana_fin,
        );

        titulo.font = {
            name: 'Arial',
            bold: true,
            size: 12,
            color: { argb: 'FF202020' },
        };

        titulo.alignment = {
            horizontal: 'center',
            vertical: 'middle',
        };

        titulo.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFEFEFEF' },
        };

        const filaTitulo = fila;
        ws.getRow(filaTitulo).height = 28;
        fila++;

        // Encabezados
        const filaHeader = fila;

        [
            'FECHA',
            ...proyectosExcel.map(p => p.nombre.toUpperCase()),
            'TOTAL POR DÍA',
        ].forEach((h, i) => {
            const c = ws.getCell(fila, colIni + i);

            c.value = h;
            c.font = {
                name: 'Arial',
                bold: true,
                size: 10,
                color: { argb: 'FFFFFFFF' },
            };

            c.fill = {
                type: 'pattern',
                pattern: 'solid',
                fgColor: { argb: 'FF171717' },
            };

            c.alignment = {
                horizontal: 'center',
                vertical: 'middle',
            };
        });

        ws.getRow(fila).height = 25;
        fila++;

        // Días
        const primeraDia = fila;

        const letraIni = ws.getColumn(colIni + 1).letter;
        const letraFin = ws.getColumn(colIni + cantidadProyectos).letter;

        for (const dia of semana.dias) {
            if (!dia.fecha) continue;

            const { y, m, d } = partes(dia.fecha);

            const cFecha = ws.getCell(fila, colIni);
            cFecha.value = new Date(Date.UTC(y, m - 1, d));
            cFecha.numFmt = 'dd/mm/yyyy';

            proyectosExcel.forEach((p, i) => {
                ws.getCell(fila, colIni + 1 + i).value = dia[p.key] ?? 0;
            });

            const totalDia = proyectosExcel.reduce(
                (total, p) => total + (dia[p.key] ?? 0),
                0,
            );

            ws.getCell(fila, colFin).value = {
                formula: `SUM(${letraIni}${fila}:${letraFin}${fila})`,
                result: totalDia,
            };

            fila++;
        }

        const ultimaDia = fila - 1;

        // Totales por proyecto
        ws.getCell(fila, colIni).value = 'TOTAL POR PROYECTO';

        proyectosExcel.forEach((p, i) => {
            const c = colIni + 1 + i;
            const letra = ws.getColumn(c).letter;

            ws.getCell(fila, c).value = {
                formula: `SUM(${letra}${primeraDia}:${letra}${ultimaDia})`,
                result: semana.total[p.key] ?? 0,
            };
        });

        // Total general de los proyectos seleccionados
        const letraTotal = ws.getColumn(colFin).letter;

        const totalGeneral = proyectosExcel.reduce(
            (total, p) => total + (semana.total[p.key] ?? 0),
            0,
        );

        ws.getCell(fila, colFin).value = {
            formula: `SUM(${letraTotal}${primeraDia}:${letraTotal}${ultimaDia})`,
            result: totalGeneral,
        };

        const filaTotal = fila;

        // Estilos generales
        for (let f = filaTitulo; f <= filaTotal; f++) {
            for (let c = colIni; c <= colFin; c++) {
                const cell = ws.getCell(f, c);

                cell.border = borde;
                cell.alignment = {
                    horizontal: 'center',
                    vertical: 'middle',
                };

                if (
                    f !== filaHeader &&
                    f !== filaTitulo &&
                    f !== filaTotal
                ) {
                    cell.font = {
                        name: 'Arial',
                        size: 10,
                        color: { argb: 'FF202020' },
                    };
                }
            }
        }

        // Fila de totales en plomo
        for (let c = colIni; c <= colFin; c++) {
            const cell = ws.getCell(filaTotal, c);

            cell.fill = {
                type: 'pattern',
                pattern: 'solid',
                fgColor: { argb: 'FFE5E5E5' },
            };

            cell.font = {
                name: 'Arial',
                size: 10,
                bold: true,
                color: { argb: 'FF202020' },
            };
        }

        ws.getRow(filaTotal).height = 24;
        fila += 2;
    }

    // Descarga
    const buffer = await wb.xlsx.writeBuffer();

    const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');

    a.href = url;
    a.download = nombreArchivo;
    a.click();

    URL.revokeObjectURL(url);
};
