// CONSTANTES Y OBJETO CONFIGURACION
const TASA_IVA = 0.21;
const DESC_CONTADO = 0.10;
const DESC_MAYOR_MONTO = 0.15;
const DESC_CLIENTE_FRECUENTE = 0.05;
const TOPE_DESCUENTO_MAX = 0.20;
const UMBRAL_COMPRA_GRANDE = 50000;

const configuracion = {
  nombreTienda: "Tienda El Ahorro",
  localidad: "Coronel Brandsen",
  moneda: "$"
};


// VARIABLES CON LET Y ARRAYS

let productos = [
  { id: 1, nombre: "Yerba mate 1kg", precio: 3600, stock: 20, categoria: "Almacén" },
  { id: 2, nombre: "Aceite girasol 1.5L", precio: 2900, stock: 12, categoria: "Almacén" },
  { id: 3, nombre: "Gaseosa cola 2.25L", precio: 2500, stock: 18, categoria: "Bebidas" }
];
let carrito = [];
let historialVentas = [];
let ultimoTicket = null;
let siguienteId = 4;
let subtotalActual = 0;
let porcentajeDescuentoActual = 0;
let montoDescuentoActual = 0;
let ivaActual = 0;
let totalFinalActual = 0;
let metodoPagoSeleccionado = "contado";
let esClienteFrecuente = false;
let mensajeErrorActual = "";

// Referencias del DOM
const formProducto = document.getElementById("form-producto");
const inputNombre = document.getElementById("prod-nombre");
const inputPrecio = document.getElementById("prod-precio");
const inputStock = document.getElementById("prod-stock");
const selectCategoria = document.getElementById("prod-categoria");
const selectMetodoPago = document.getElementById("metodo-pago");
const checkClienteFrecuente = document.getElementById("cliente-frecuente");
const mensajeErrorEl = document.getElementById("mensaje-error");
const listaCatalogoEl = document.getElementById("lista-catalogo");
const listaCarritoEl = document.getElementById("lista-carrito");
const totalTiempoRealEl = document.getElementById("total-tiempo-real");
const resSubtotalEl = document.getElementById("res-subtotal");
const resPorcentajeDescEl = document.getElementById("res-porcentaje-desc");
const resDescuentoEl = document.getElementById("res-descuento");
const resIvaEl = document.getElementById("res-iva");
const resTotalEl = document.getElementById("res-total");
const ticketSalidaEl = document.getElementById("ticket-salida");

// FUNCIONES

function formatearPesos(valor) {
  return `${configuracion.moneda}${Number(valor).toFixed(2)}`;
}

function validarFormulario(nombre, precio, stock, categoria) {
  const nombreLimpio = nombre.trim();
  const precioNum = Number(precio);
  const stockNum = Number(stock);

  if (nombreLimpio.length < 2) {
    mensajeErrorActual = "Ingresá un nombre de producto válido (mínimo 2 caracteres).";
    return false;
  } else if (isNaN(precioNum) || precioNum <= 0) {
    mensajeErrorActual = "El precio unitario debe ser mayor a 0.";
    return false;
  } else if (!Number.isInteger(stockNum) || stockNum <= 0) {
    mensajeErrorActual = "El stock disponible debe ser un número entero mayor a 0.";
    return false;
  } else if (categoria === "") {
    mensajeErrorActual = "Seleccioná una categoría para el producto.";
    return false;
  }

  mensajeErrorActual = "";
  return true;
}

function agregarProducto(evento) {
  evento.preventDefault();

  const nombre = inputNombre.value;
  const precio = parseFloat(inputPrecio.value);
  const stock = parseInt(inputStock.value, 10);
  const categoria = selectCategoria.value;

  if (!validarFormulario(nombre, precio, stock, categoria)) {
    mensajeErrorEl.textContent = mensajeErrorActual;
    return;
  }

  mensajeErrorEl.textContent = "";

  // Objeto producto
  const producto = {
    id: siguienteId,
    nombre: nombre.trim(),
    precio: precio,
    stock: stock,
    categoria: categoria
  };

  siguienteId++;
  productos.push(producto);
  formProducto.reset();
  mostrarCatalogo();
}

function agregarAlCarrito(idProducto) {
  let productoEncontrado = null;

  for (let i = 0; i < productos.length; i++) {
    if (productos[i].id === idProducto) {
      productoEncontrado = productos[i];
      break;
    }
  }

  if (!productoEncontrado || productoEncontrado.stock <= 0) {
    alert("No hay stock disponible de este producto.");
    return;
  }

  let itemEnCarrito = null;
  for (let j = 0; j < carrito.length; j++) {
    if (carrito[j].id === idProducto) {
      itemEnCarrito = carrito[j];
      break;
    }
  }

  if (itemEnCarrito) {
    itemEnCarrito.cantidad++;
  } else {
    carrito.push({
      id: productoEncontrado.id,
      nombre: productoEncontrado.nombre,
      precio: productoEncontrado.precio,
      cantidad: 1
    });
  }

  productoEncontrado.stock--;
  mostrarCatalogo();
  mostrarCarrito();
  calcularTotales();
}

function cambiarCantidad(idProducto, delta) {
  let itemCarrito = null;
  for (let i = 0; i < carrito.length; i++) {
    if (carrito[i].id === idProducto) {
      itemCarrito = carrito[i];
      break;
    }
  }

  let prodCatalogo = null;
  for (let j = 0; j < productos.length; j++) {
    if (productos[j].id === idProducto) {
      prodCatalogo = productos[j];
      break;
    }
  }

  if (!itemCarrito || !prodCatalogo) {
    return;
  }

  if (delta > 0) {
    if (prodCatalogo.stock > 0) {
      itemCarrito.cantidad++;
      prodCatalogo.stock--;
    } else {
      alert("Sin más stock disponible para sumar.");
    }
  } else if (delta < 0) {
    itemCarrito.cantidad--;
    prodCatalogo.stock++;
    if (itemCarrito.cantidad <= 0) {
      eliminarDelCarrito(idProducto, false);
      return;
    }
  }

  mostrarCatalogo();
  mostrarCarrito();
  calcularTotales();
}

function eliminarDelCarrito(idProducto, devolverStock = true) {
  const nuevoCarrito = [];

  for (let i = 0; i < carrito.length; i++) {
    if (carrito[i].id === idProducto) {
      if (devolverStock) {
        for (let j = 0; j < productos.length; j++) {
          if (productos[j].id === idProducto) {
            productos[j].stock += carrito[i].cantidad;
            break;
          }
        }
      }
    } else {
      nuevoCarrito.push(carrito[i]);
    }
  }

  carrito = nuevoCarrito;
  mostrarCatalogo();
  mostrarCarrito();
  calcularTotales();
}

function calcularTotales() {
  let suma = 0;

  for (let i = 0; i < carrito.length; i++) {
    suma += carrito[i].precio * carrito[i].cantidad;
  }

  subtotalActual = suma;
  metodoPagoSeleccionado = selectMetodoPago.value;
  esClienteFrecuente = checkClienteFrecuente.checked;

  let descPago = 0;
  switch (metodoPagoSeleccionado) {
    case "contado":
      descPago = DESC_CONTADO;
      break;
    case "debito":
    case "transferencia":
    case "credito":
    default:
      descPago = 0;
      break;
  }

  let descMonto = 0;
  if (subtotalActual > UMBRAL_COMPRA_GRANDE) {
    descMonto = DESC_MAYOR_MONTO;
  }

  let descFrecuente = 0;
  if (esClienteFrecuente && subtotalActual > 0) {
    descFrecuente = DESC_CLIENTE_FRECUENTE;
  }

  const acumulado = descPago + descMonto + descFrecuente;

  if (subtotalActual === 0) {
    porcentajeDescuentoActual = 0;
  } else if (acumulado > TOPE_DESCUENTO_MAX || (descMonto > 0 && descPago > 0)) {
    porcentajeDescuentoActual = Math.min(acumulado, TOPE_DESCUENTO_MAX);
  } else {
    porcentajeDescuentoActual = acumulado;
  }

  montoDescuentoActual = subtotalActual * porcentajeDescuentoActual;
  const baseImponible = subtotalActual - montoDescuentoActual;
  ivaActual = baseImponible * TASA_IVA;
  totalFinalActual = baseImponible + ivaActual;

  totalTiempoRealEl.textContent = formatearPesos(subtotalActual);
  resSubtotalEl.textContent = formatearPesos(subtotalActual);
  resPorcentajeDescEl.textContent = `${Math.round(porcentajeDescuentoActual * 100)}%`;
  resDescuentoEl.textContent = `-${formatearPesos(montoDescuentoActual)}`;
  resIvaEl.textContent = formatearPesos(ivaActual);
  resTotalEl.textContent = formatearPesos(totalFinalActual);
}

function mostrarCatalogo() {
  listaCatalogoEl.innerHTML = "";

  if (productos.length === 0) {
    listaCatalogoEl.innerHTML = '<p class="empty-msg">No hay productos registrados.</p>';
    return;
  }

  productos.forEach((prod) => {
    const li = document.createElement("div");
    li.className = "item-row";

    const info = document.createElement("div");
    info.innerHTML = `<strong>${prod.nombre}</strong> (${prod.categoria})<br><small>${formatearPesos(prod.precio)} · Stock: ${prod.stock}</small>`;

    const btnAgregar = document.createElement("button");
    btnAgregar.type = "button";
    btnAgregar.className = "btn btn-primary btn-sm";
    btnAgregar.textContent = prod.stock > 0 ? "Agregar" : "Sin stock";
    btnAgregar.disabled = prod.stock <= 0;
    btnAgregar.addEventListener("click", () => agregarAlCarrito(prod.id));

    li.appendChild(info);
    li.appendChild(btnAgregar);
    listaCatalogoEl.appendChild(li);
  });
}

function mostrarCarrito() {
  listaCarritoEl.innerHTML = "";

  if (carrito.length === 0) {
    listaCarritoEl.innerHTML = '<p class="empty-msg">El carrito está vacío.</p>';
    return;
  }

  carrito.forEach((item) => {
    const row = document.createElement("div");
    row.className = "item-row";

    const detalle = document.createElement("div");
    const subtotalItem = item.precio * item.cantidad;
    detalle.innerHTML = `<strong>${item.nombre}</strong><br><small>${item.cantidad} x ${formatearPesos(item.precio)} = ${formatearPesos(subtotalItem)}</small>`;

    const acciones = document.createElement("div");
    acciones.className = "item-actions";

    const btnMenos = document.createElement("button");
    btnMenos.type = "button";
    btnMenos.className = "btn btn-secondary btn-sm";
    btnMenos.textContent = "-";
    btnMenos.addEventListener("click", () => cambiarCantidad(item.id, -1));

    const btnMas = document.createElement("button");
    btnMas.type = "button";
    btnMas.className = "btn btn-secondary btn-sm";
    btnMas.textContent = "+";
    btnMas.addEventListener("click", () => cambiarCantidad(item.id, 1));

    const btnQuitar = document.createElement("button");
    btnQuitar.type = "button";
    btnQuitar.className = "btn btn-danger btn-sm";
    btnQuitar.textContent = "X";
    btnQuitar.addEventListener("click", () => eliminarDelCarrito(item.id, true));

    acciones.appendChild(btnMenos);
    acciones.appendChild(btnMas);
    acciones.appendChild(btnQuitar);

    row.appendChild(detalle);
    row.appendChild(acciones);
    listaCarritoEl.appendChild(row);
  });
}

function finalizarVenta() {
  if (carrito.length === 0) {
    alert("Agregá al menos un producto al carrito antes de finalizar la venta.");
    return;
  }

  calcularTotales();
  const fechaHora = new Date().toLocaleString("es-AR");
  const numeroTicket = historialVentas.length + 1;

  // Objeto ticket
  const ticket = {
    numero: numeroTicket,
    fechaHora: fechaHora,
    tienda: configuracion.nombreTienda,
    localidad: configuracion.localidad,
    items: carrito.map((item) => ({ ...item })),
    subtotal: subtotalActual,
    porcentajeDescuento: Math.round(porcentajeDescuentoActual * 100),
    montoDescuento: montoDescuentoActual,
    iva: ivaActual,
    total: totalFinalActual
  };

  ultimoTicket = ticket;
  historialVentas.push(ticket);

  let htmlDetalle = "";
  ticket.items.forEach((item) => {
    const lineaTotal = item.precio * item.cantidad;
    htmlDetalle += `<div class="ticket-linea"><span>${item.cantidad}x ${item.nombre}</span><span>${formatearPesos(lineaTotal)}</span></div>`;
  });

  ticketSalidaEl.classList.remove("ticket-generado");
  void ticketSalidaEl.offsetWidth;
  ticketSalidaEl.classList.add("ticket-generado");

  ticketSalidaEl.innerHTML = `
    <div><strong>${ticket.tienda.toUpperCase()}</strong></div>
    <div>${ticket.localidad} · Ticket #${ticket.numero}</div>
    <div>Fecha y hora: ${ticket.fechaHora}</div>
    <hr class="ticket-hr" />
    ${htmlDetalle}
    <hr class="ticket-hr" />
    <div class="ticket-linea"><span>Subtotal:</span><span>${formatearPesos(ticket.subtotal)}</span></div>
    <div class="ticket-linea"><span>Descuento (${ticket.porcentajeDescuento}%):</span><span>-${formatearPesos(ticket.montoDescuento)}</span></div>
    <div class="ticket-linea"><span>IVA (21%):</span><span>${formatearPesos(ticket.iva)}</span></div>
    <div class="ticket-linea"><strong>TOTAL FINAL:</strong><strong>${formatearPesos(ticket.total)}</strong></div>
  `;

  carrito = [];
  mostrarCarrito();
  calcularTotales();
}

// EVENT LISTENERS
formProducto.addEventListener("submit", agregarProducto);
selectMetodoPago.addEventListener("change", calcularTotales);
checkClienteFrecuente.addEventListener("change", calcularTotales);
document.getElementById("btn-finalizar-venta").addEventListener("click", finalizarVenta);
document.getElementById("btn-vaciar-carrito").addEventListener("click", () => {
  while (carrito.length > 0) {
    eliminarDelCarrito(carrito[0].id, true);
  }
});
document.getElementById("btn-limpiar-form").addEventListener("click", () => {
  formProducto.reset();
  mensajeErrorEl.textContent = "";
  calcularTotales();
});
document.getElementById("btn-imprimir-ticket").addEventListener("click", () => {
  window.print();
});

mostrarCatalogo();
mostrarCarrito();
calcularTotales();