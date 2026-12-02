<?php


date_default_timezone_set("America/Argentina/Buenos_Aires");

// Variables de configuración y cálculo con $
$nombreTienda = "Tienda El Ahorro";
$localidadTienda = "Coronel Brandsen";
$tasaIva = 0.21;
$topeDescuento = 0.20;
$umbralCompraGrande = 50000.0;

// Variables de formulario y estado
$errores = [];
$nombreProducto = "";
$precioUnitario = 0.0;
$stockDisponible = 0;
$cantidadVenta = 1;
$categoria = "";
$metodoPago = "contado";
$esClienteFrecuente = false;

$subtotal = 0.0;
$porcentajeDescuento = 0.0;
$montoDescuento = 0.0;
$baseImponible = 0.0;
$montoIva = 0.0;
$totalFinal = 0.0;
$fechaHoraTicket = date("d/m/Y H:i:s");

// Función básica para limpiar texto de entrada
function limpiarTexto(string $texto): string {
    return htmlspecialchars(trim($texto), ENT_QUOTES, "UTF-8");
}

// Función básica para calcular descuento acumulable (máximo 20%)
function calcularPorcentajeDescuento(float $subtotal, string $metodoPago, bool $clienteFrecuente, float $umbral, float $tope): float {
    $descuento = 0.0;

    if ($metodoPago === "contado") {
        $descuento += 0.10;
    }

    if ($subtotal > $umbral) {
        $descuento += 0.15;
    }

    if ($clienteFrecuente) {
        $descuento += 0.05;
    }

    if ($descuento > $tope) {
        $descuento = $tope;
    }

    return $descuento;
}

// Función básica para formatear moneda
function formatearMoneda(float $monto): string {
    return "$" . number_format($monto, 2, ",", ".");
}

// Procesamiento POST y validación de formulario
if ($_SERVER["REQUEST_METHOD"] === "POST") {
    $nombreProducto = limpiarTexto($_POST["prod_nombre"] ?? "");
    $precioUnitario = filter_var($_POST["prod_precio"] ?? 0, FILTER_VALIDATE_FLOAT);
    $stockDisponible = filter_var($_POST["prod_stock"] ?? 0, FILTER_VALIDATE_INT);
    $cantidadVenta = filter_var($_POST["cantidad_venta"] ?? 1, FILTER_VALIDATE_INT);
    $categoria = limpiarTexto($_POST["prod_categoria"] ?? "");
    $metodoPago = limpiarTexto($_POST["metodo_pago"] ?? "contado");
    $esClienteFrecuente = isset($_POST["cliente_frecuente"]);

    if ($cantidadVenta === false || $cantidadVenta <= 0) {
        $cantidadVenta = 1;
    }

    if (mb_strlen($nombreProducto) < 2) {
        $errores[] = "El nombre del producto es obligatorio y debe tener al menos 2 caracteres.";
    }

    if ($precioUnitario === false || $precioUnitario <= 0) {
        $errores[] = "El precio unitario debe ser un número mayor a 0.";
    }

    if ($stockDisponible === false || $stockDisponible <= 0) {
        $errores[] = "El stock disponible debe ser un número entero mayor a 0.";
    }

    if ($stockDisponible !== false && $cantidadVenta > $stockDisponible) {
        $errores[] = "La cantidad a vender (" . $cantidadVenta . ") supera el stock disponible (" . $stockDisponible . ").";
    }

    if ($categoria === "") {
        $errores[] = "Debe seleccionar una categoría para el producto.";
    }

    $metodosValidos = ["contado", "debito", "credito", "transferencia"];
    if (!in_array($metodoPago, $metodosValidos, true)) {
        $errores[] = "El método de pago seleccionado no es válido.";
    }

    // Si no hay errores, calcular venta, descuentos e IVA
    if (empty($errores)) {
        $subtotal = (float)$precioUnitario * (int)$cantidadVenta;
        $porcentajeDescuento = calcularPorcentajeDescuento(
            $subtotal,
            $metodoPago,
            $esClienteFrecuente,
            $umbralCompraGrande,
            $topeDescuento
        );
        $montoDescuento = $subtotal * $porcentajeDescuento;
        $baseImponible = $subtotal - $montoDescuento;
        $montoIva = $baseImponible * $tasaIva;
        $totalFinal = $baseImponible + $montoIva;
    }
}
?>
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Procesamiento de Venta PHP - <?php echo $nombreTienda; ?></title>
  <link rel="stylesheet" href="styles.css" />
</head>
<body>
  <header class="site-header">
    <div class="container header-content">
      <div>
        <h1><?php echo $nombreTienda; ?></h1>
        <p class="subtitle">Confirmación y procesamiento en servidor PHP · <?php echo $localidadTienda; ?></p>
      </div>
      <span class="badge-modo">PHP activo</span>
    </div>
  </header>

  <main class="container" style="margin-bottom: 2rem;">
    <section class="card">
      <h2>Resultado del procesamiento en PHP</h2>

      <?php if ($_SERVER["REQUEST_METHOD"] !== "POST"): ?>
        <?php
        echo "<p class='empty-msg'>No se recibieron datos por POST todavía. Completá el formulario desde <a href='index.html'>index.html</a> para validar y generar el ticket.</p>";
        ?>

      <?php elseif (!empty($errores)): ?>
        <div class="error-msg">
          <?php
          echo "<p>Se encontraron los siguientes errores de validación:</p><ul>";
          foreach ($errores as $error) {
              echo "<li>" . $error . "</li>";
          }
          echo "</ul>";
          ?>
        </div>
        <div class="btn-group">
          <a href="index.html" class="btn btn-secondary">Volver al formulario</a>
        </div>

      <?php else: ?>
        <?php
        $stockRestante = (int)$stockDisponible - (int)$cantidadVenta;
        $porcentajeTexto = (int)round($porcentajeDescuento * 100);
        $clienteTexto = $esClienteFrecuente ? "Sí (+5%)" : "No";

        echo "<p><strong>Producto registrado/procesado:</strong> " . $nombreProducto . " (" . $categoria . ")</p>";
        echo "<p><strong>Stock inicial:</strong> " . (int)$stockDisponible . " u. · <strong>Stock restante estimado:</strong> " . $stockRestante . " u.</p>";
        echo "<p><strong>Método de pago:</strong> " . ucfirst($metodoPago) . " · <strong>Cliente frecuente:</strong> " . $clienteTexto . "</p>";
        ?>

        <div class="ticket-box ticket-generado" style="margin-top: 1rem;">
          <?php
          echo "<div><strong>" . strtoupper($nombreTienda) . "</strong></div>";
          echo "<div>" . $localidadTienda . " · Confirmación PHP</div>";
          echo "<div>Fecha y hora: " . $fechaHoraTicket . "</div>";
          echo "<hr class='ticket-hr' />";
          echo "<div class='ticket-linea'><span>" . (int)$cantidadVenta . "x " . $nombreProducto . " (" . formatearMoneda((float)$precioUnitario) . ")</span><span>" . formatearMoneda($subtotal) . "</span></div>";
          echo "<hr class='ticket-hr' />";
          echo "<div class='ticket-linea'><span>Subtotal:</span><span>" . formatearMoneda($subtotal) . "</span></div>";
          echo "<div class='ticket-linea'><span>Descuento (" . $porcentajeTexto . "%):</span><span>-" . formatearMoneda($montoDescuento) . "</span></div>";
          echo "<div class='ticket-linea'><span>IVA (21%):</span><span>" . formatearMoneda($montoIva) . "</span></div>";
          echo "<div class='ticket-linea'><strong>TOTAL FINAL:</strong><strong>" . formatearMoneda($totalFinal) . "</strong></div>";
          ?>
        </div>

        <div class="btn-group">
          <button type="button" onclick="window.print()" class="btn btn-secondary">Imprimir ticket</button>
          <a href="index.html" class="btn btn-primary">Volver a la tienda</a>
        </div>
      <?php endif; ?>
    </section>
  </main>

  <footer class="site-footer">
    <div class="container">
      <p><?php echo $nombreTienda; ?> · <?php echo $localidadTienda; ?></p>
    </div>
  </footer>
</body>
</html>