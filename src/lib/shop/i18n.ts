/** EN/ES labels for customer-facing estimate/approval pages and key shop labels. No i18n library. */
export type Lang = "en" | "es"

export const t = {
  en: {
    estimate: "Estimate", customer: "Customer", vehicle: "Vehicle", plate: "Plate", mileage: "Mileage",
    laborRate: "Labor rate", hour: "hour", type: "Type", description: "Description", qtyHrs: "Qty / hrs",
    rate: "Rate", amount: "Amount", labor: "Labor", parts: "Parts", subtotal: "Subtotal",
    taxOnParts: "on parts", estimatedTotal: "Estimated total", printPdf: "Print / Save PDF",
    backToVehicle: "Back to vehicle",
    estimateNote: "This is an estimate only. Final charges may change if additional work is needed — we will call for your approval before doing anything beyond the work listed above. Labor uses shop menu standard times.",
    signature: "Customer signature", date: "Date",
    approve: "Approve", decline: "Decline", approved: "Approved", declined: "Declined", pending: "Waiting for your decision",
    approveAll: "Approve all", yourName: "Your name", namePlaceholder: "Type your name to sign",
    approvalIntro: "Please review the work below and approve or decline each job. Nothing is done without your approval.",
    decidedBy: "Decided by", on: "on", inspection: "Vehicle inspection", photos: "Photos",
    pass: "OK", attention: "Needs attention soon", fail: "Needs repair now",
    linkExpired: "This estimate link has expired or was replaced. Please call the shop for a new one.",
    thanks: "Thank you — the shop has your decision.",
    dashboard: "Dashboard", finder: "Finder", pendingJobs: "Pending jobs", invoices: "Invoices", vendors: "Vendors",
    openJobs: "Open jobs", waitingParts: "Waiting on parts", readyToInvoice: "Ready to invoice",
    unpaidInvoices: "Unpaid invoices", bays: "Bays", queue: "Queue", partsTab: "Parts",
    shopControl: "Shop control", notInvoiced: "not invoiced", neededOrOnOrder: "needed or on order",
    completed: "completed", awaitingPayment: "awaiting payment",
  },
  es: {
    estimate: "Estimado", customer: "Cliente", vehicle: "Vehículo", plate: "Placa", mileage: "Millaje",
    laborRate: "Tarifa de mano de obra", hour: "hora", type: "Tipo", description: "Descripción", qtyHrs: "Cant. / hrs",
    rate: "Precio", amount: "Importe", labor: "Mano de obra", parts: "Repuestos", subtotal: "Subtotal",
    taxOnParts: "en repuestos", estimatedTotal: "Total estimado", printPdf: "Imprimir / Guardar PDF",
    backToVehicle: "Volver al vehículo",
    estimateNote: "Esto es solo un estimado. El cargo final puede cambiar si se necesita trabajo adicional — le llamaremos para su aprobación antes de hacer algo más allá del trabajo indicado arriba. La mano de obra usa los tiempos estándar del menú del taller.",
    signature: "Firma del cliente", date: "Fecha",
    approve: "Aprobar", decline: "Rechazar", approved: "Aprobado", declined: "Rechazado", pending: "Esperando su decisión",
    approveAll: "Aprobar todo", yourName: "Su nombre", namePlaceholder: "Escriba su nombre para firmar",
    approvalIntro: "Por favor revise el trabajo a continuación y apruebe o rechace cada trabajo. No se hace nada sin su aprobación.",
    decidedBy: "Decidido por", on: "el", inspection: "Inspección del vehículo", photos: "Fotos",
    pass: "Bien", attention: "Necesita atención pronto", fail: "Necesita reparación ahora",
    linkExpired: "Este enlace de estimado expiró o fue reemplazado. Llame al taller para uno nuevo.",
    thanks: "Gracias — el taller ya tiene su decisión.",
    dashboard: "Panel", finder: "Buscar", pendingJobs: "Trabajos pendientes", invoices: "Facturas", vendors: "Proveedores",
    openJobs: "Trabajos abiertos", waitingParts: "Esperando repuestos", readyToInvoice: "Listo para facturar",
    unpaidInvoices: "Facturas sin pagar", bays: "Bahías", queue: "Cola", partsTab: "Repuestos",
    shopControl: "Control del taller", notInvoiced: "sin facturar", neededOrOnOrder: "necesarios o en pedido",
    completed: "completados", awaitingPayment: "esperando pago",
  },
} as const

export type Labels = (typeof t)["en"]

export const INSPECTION_ITEMS = [
  { key: "tires", en: "Tires & tread", es: "Llantas y banda de rodadura" },
  { key: "brakes", en: "Brakes", es: "Frenos" },
  { key: "battery", en: "Battery & charging", es: "Batería y carga" },
  { key: "fluids", en: "Fluids & leaks", es: "Fluidos y fugas" },
  { key: "lights", en: "Lights & wipers", es: "Luces y limpiaparabrisas" },
  { key: "exhaust", en: "Exhaust & underbody", es: "Escape y parte inferior" },
] as const
