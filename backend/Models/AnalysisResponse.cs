namespace ProjectAnalyser.Api.Models;

public sealed class AnalysisResponse
{
    public required string OriginalRequest { get; init; }

    public required List<AnalysisPoint> AnalysisPoints { get; init; } = [];

    public string? Summary { get; init; }

    public required bool Success { get; init; }
}
