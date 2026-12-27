using System.Drawing.Printing;
using System.Text.Json;
using PdfiumPrinter;

internal sealed record PrintRequest(
    string PdfPath, string PrinterName, string? PaperFormat,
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
                using var settings = new PrinterSettings { PrinterName = name };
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

        using var printerSettings = new PrinterSettings { PrinterName = request.PrinterName };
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
            Color = !string.Equals(request.ColorMode, "grayscale", StringComparison.OrdinalIgnoreCase),
            Margins = new Margins(0, 0, 0, 0)
        };

        var requestedPaper = ResolvePaperName(request.PaperFormat);
        if (!string.IsNullOrEmpty(requestedPaper))
        {
            var match = printerSettings.PaperSizes.Cast<PaperSize>()
                .FirstOrDefault(p => p.PaperName.Contains(requestedPaper, StringComparison.OrdinalIgnoreCase));
            if (match != null) pageSettings.PaperSize = match;
        }
        else if (request.UniformPageSize && request.PageWidthMm is > 10 && request.PageHeightMm is > 10)
        {
            var width = (int)Math.Round(request.PageWidthMm.Value / 25.4 * 100);
            var height = (int)Math.Round(request.PageHeightMm.Value / 25.4 * 100);
            var match = printerSettings.PaperSizes.Cast<PaperSize>()
                .OrderBy(p => Math.Abs(p.Width - width) + Math.Abs(p.Height - height))
                .FirstOrDefault(p => Math.Abs(p.Width - width) < 8 && Math.Abs(p.Height - height) < 8);
            if (match != null) pageSettings.PaperSize = match;
        }

        var resolutionKind = request.Quality switch {
            "draft" => PrinterResolutionKind.Draft,
            "normal" => PrinterResolutionKind.Medium,
            _ => PrinterResolutionKind.High
        };
        var bestResolution = printerSettings.PrinterResolutions.Cast<PrinterResolution>()
            .OrderBy(r => r.Kind == resolutionKind ? 0 : r.Kind == PrinterResolutionKind.Custom ? 2 : 1)
            .FirstOrDefault();
        if (bestResolution != null) pageSettings.PrinterResolution = bestResolution;

        document.DefaultPageSettings = pageSettings;
        document.Print();
    }

    private static string? ResolvePaperName(string? format)
    {
        if (string.IsNullOrWhiteSpace(format) || format.Equals("Original", StringComparison.OrdinalIgnoreCase)) return null;
        return format switch {
            "A4" => "A4", "Carta" or "Letter" => "Letter", "Legal" => "Legal",
            "A3" => "A3", "Oficio" => "Folio", _ => format
        };
    }

    private static void WriteJson(object value) => Console.WriteLine(JsonSerializer.Serialize(value, JsonOptions));
}
