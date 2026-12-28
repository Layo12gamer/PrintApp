using System.Drawing.Printing;
using System.Text.Json;
using PdfiumPrinter;

internal sealed record PrintRequest(
    string PdfPath, string PrinterName, string? PaperFormat, string? Orientation,
    double? PageWidthMm, double? PageHeightMm, bool UniformPageSize,
    int Copies, bool Collate, string ColorMode, string Duplex,
    string Quality, string JobTitle
);

internal static class Program
{
    private static readonly JsonSerializerOptions JsonOptions = new() { PropertyNamingPolicy = JsonNamingPolicy.CamelCase };

    [STAThread]
    private static int Main(string[] args)
    {
        try
        {
            if (args.Length == 0 || args[0] == "printers")
            {
                WriteJson(ListPrinters());
                return 0;
            }
            if (args[0] == "print" && args.Length == 2)
            {
                var request = JsonSerializer.Deserialize<PrintRequest>(File.ReadAllText(args[1]), JsonOptions)
                    ?? throw new InvalidOperationException("La solicitud de impresión está vacía.");
                PrintPdf(request);
                WriteJson(new { ok = true, printerName = request.PrinterName, message = "Trabajo enviado a la cola de impresión de Windows." });
                return 0;
            }
            throw new ArgumentException("Uso: PrintApp.PrintEngine.exe printers | print <request.json>");
        }
        catch (Exception ex)
        {
            WriteJson(new { ok = false, error = ex.Message });
            return 1;
        }
    }

    private static object ListPrinters()
    {
        var defaultName = new PrinterSettings().PrinterName;
        var printers = new List<object>();
        foreach (string name in PrinterSettings.InstalledPrinters)
        {
            try
            {
                var settings = new PrinterSettings { PrinterName = name };
                printers.Add(new {
                    name,
                    isDefault = string.Equals(name, defaultName, StringComparison.OrdinalIgnoreCase),
                    isValid = settings.IsValid,
                    canDuplex = settings.CanDuplex,
                    paperSizes = settings.PaperSizes.Cast<PaperSize>()
                        .Select(p => new { name = p.PaperName, width = p.Width, height = p.Height, kind = (int)p.Kind }).ToArray()
                });
            }
            catch
            {
                printers.Add(new { name, isDefault = string.Equals(name, defaultName, StringComparison.OrdinalIgnoreCase), isValid = false, canDuplex = false, paperSizes = Array.Empty<object>() });
            }
        }
        return new { ok = true, defaultPrinter = defaultName, printers };
    }

    private static void PrintPdf(PrintRequest request)
    {
        if (!OperatingSystem.IsWindows())
            throw new PlatformNotSupportedException("El motor nativo de impresión solo está disponible en Windows.");
        if (string.IsNullOrWhiteSpace(request.PdfPath) || !File.Exists(request.PdfPath))
            throw new FileNotFoundException("No se encontró el PDF que se va a imprimir.");
        using (var stream = File.OpenRead(request.PdfPath))
        {
            Span<byte> header = stackalloc byte[5];
            if (stream.Read(header) != 5 || System.Text.Encoding.ASCII.GetString(header) != "%PDF-")
                throw new InvalidDataException("El archivo no tiene una cabecera PDF válida.");
        }

        var printerSettings = new PrinterSettings { PrinterName = request.PrinterName };
        if (!printerSettings.IsValid)
            throw new InvalidOperationException($"La impresora «{request.PrinterName}» no está instalada o no está disponible.");

        printerSettings.Copies = (short)Math.Clamp(request.Copies, 1, 999);
        printerSettings.Collate = request.Collate;
        printerSettings.PrintRange = PrintRange.AllPages;
        printerSettings.Duplex = request.Duplex == "double" && printerSettings.CanDuplex ? Duplex.Vertical : Duplex.Simplex;

        using var pdf = PdfDocument.Load(request.PdfPath);
        using var document = pdf.CreatePrintDocument(new PdfPrintSettings(PdfPrintMode.ShrinkToMargin, null));
        document.DocumentName = string.IsNullOrWhiteSpace(request.JobTitle) ? "Print App" : request.JobTitle;
        document.PrinterSettings = printerSettings;
        document.PrintController = new StandardPrintController();
        document.OriginAtMargins = false;

        var pageSettings = new PageSettings(printerSettings) {
            Landscape = string.Equals(request.Orientation, "horizontal", StringComparison.OrdinalIgnoreCase),
            Color = !string.Equals(request.ColorMode, "grayscale", StringComparison.OrdinalIgnoreCase),
            Margins = new Margins(0, 0, 0, 0)
        };

        var requestedSize = ResolvePaperDimensions(request.PaperFormat, request.PageWidthMm, request.PageHeightMm, request.UniformPageSize);
        if (requestedSize is not null)
        {
            var match = printerSettings.PaperSizes.Cast<PaperSize>()
                .Select(p => new { Paper = p, Delta = Math.Min(
                    Math.Abs(p.Width - requestedSize.Value.Width) + Math.Abs(p.Height - requestedSize.Value.Height),
                    Math.Abs(p.Width - requestedSize.Value.Height) + Math.Abs(p.Height - requestedSize.Value.Width)) })
                .OrderBy(x => x.Delta)
                .FirstOrDefault();
            if (match is null || match.Delta > 16)
                throw new InvalidOperationException("El controlador de la impresora no ofrece el tamaño de papel seleccionado. Configura ese papel en las preferencias de Windows o elige otro formato.");
            pageSettings.PaperSize = match.Paper;
        }

        // Prefer a real DPI value reported by the driver. If the driver only exposes
        // named quality modes, use an exact mode match; otherwise keep its default.
        // Keep the selected quality aligned with the Print Center labels:
        // Draft = 150 DPI, Standard = 200 DPI, High = 300 DPI.
        var targetDpi = request.Quality switch {
            "draft" => 150,
            "normal" => 200,
            _ => 300
        };
        var availableResolutions = printerSettings.PrinterResolutions.Cast<PrinterResolution>().ToArray();
        var numericResolution = availableResolutions
            .Where(r => r.X > 0 && r.Y > 0)
            .OrderBy(r => Math.Abs(r.X - targetDpi) + Math.Abs(r.Y - targetDpi))
            .FirstOrDefault();
        if (numericResolution != null) {
            pageSettings.PrinterResolution = numericResolution;
        } else {
            var resolutionKind = request.Quality switch {
                "draft" => PrinterResolutionKind.Draft,
                "normal" => PrinterResolutionKind.Medium,
                _ => PrinterResolutionKind.High
            };
            var namedResolution = availableResolutions.FirstOrDefault(r => r.Kind == resolutionKind);
            if (namedResolution != null) pageSettings.PrinterResolution = namedResolution;
        }

        document.DefaultPageSettings = pageSettings;
        document.Print();
    }

    private static (int Width, int Height)? ResolvePaperDimensions(string? format, double? widthMm, double? heightMm, bool uniform)
    {
        if (string.Equals(format, "A4", StringComparison.OrdinalIgnoreCase)) return (827, 1169);
        if (string.Equals(format, "Carta", StringComparison.OrdinalIgnoreCase) || string.Equals(format, "Letter", StringComparison.OrdinalIgnoreCase)) return (850, 1100);
        if (string.Equals(format, "Legal", StringComparison.OrdinalIgnoreCase)) return (850, 1400);
        if (string.Equals(format, "Oficio", StringComparison.OrdinalIgnoreCase)) return (850, 1300);
        if (string.Equals(format, "A3", StringComparison.OrdinalIgnoreCase)) return (1169, 1654);
        if (string.Equals(format, "Original", StringComparison.OrdinalIgnoreCase) && uniform && widthMm is > 10 && heightMm is > 10)
            return ((int)Math.Round(widthMm.Value / 25.4 * 100), (int)Math.Round(heightMm.Value / 25.4 * 100));
        return null;
    }

    private static void WriteJson(object value) => Console.WriteLine(JsonSerializer.Serialize(value, JsonOptions));
}
