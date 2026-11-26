Add-Type -AssemblyName System.Drawing
$projectPath = Split-Path -Parent $PSScriptRoot
foreach ($iconSize in @(192, 512)) {
    $bitmap = [System.Drawing.Bitmap]::new($iconSize, $iconSize)
    $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
    $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $graphics.Clear([System.Drawing.ColorTranslator]::FromHtml('#32664e'))
    $graphics.ScaleTransform(($iconSize / 512.0), ($iconSize / 512.0))
    $pen = [System.Drawing.Pen]::new([System.Drawing.ColorTranslator]::FromHtml('#edf3d8'), 17)
    $pen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $pen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $pen.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round
    $graphics.DrawLine($pen, 256, 349, 256, 244)
    $leftLeaf = [System.Drawing.Drawing2D.GraphicsPath]::new()
    $leftLeaf.AddBezier(256, 285, 160, 294, 129, 232, 141, 178)
    $leftLeaf.AddBezier(141, 178, 221, 174, 262, 221, 256, 285)
    $graphics.DrawPath($pen, $leftLeaf)
    $rightLeaf = [System.Drawing.Drawing2D.GraphicsPath]::new()
    $rightLeaf.AddBezier(256, 244, 251, 166, 298, 114, 371, 128)
    $rightLeaf.AddBezier(371, 128, 371, 205, 324, 253, 256, 244)
    $graphics.DrawPath($pen, $rightLeaf)
    $book = [System.Drawing.Drawing2D.GraphicsPath]::new()
    $book.AddBezier(139, 343, 187, 326, 219, 334, 256, 359)
    $book.AddBezier(256, 359, 294, 334, 328, 326, 373, 343)
    $book.AddLine(373, 343, 373, 385)
    $book.AddBezier(373, 385, 327, 370, 293, 381, 256, 400)
    $book.AddBezier(256, 400, 219, 381, 186, 370, 139, 385)
    $book.CloseFigure()
    $graphics.DrawPath($pen, $book)
    $graphics.DrawLine($pen, 256, 359, 256, 400)
    $bitmap.Save((Join-Path $projectPath "public/icon-$iconSize.png"), [System.Drawing.Imaging.ImageFormat]::Png)
    if ($iconSize -eq 512) { $bitmap.Save((Join-Path $projectPath 'public/icon-maskable.png'), [System.Drawing.Imaging.ImageFormat]::Png) }
    $leftLeaf.Dispose(); $rightLeaf.Dispose(); $book.Dispose(); $pen.Dispose(); $graphics.Dispose(); $bitmap.Dispose()
}
