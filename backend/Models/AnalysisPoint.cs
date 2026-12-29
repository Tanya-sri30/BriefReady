namespace ProjectAnalyser.Api.Models;

public sealed class AnalysisPoint
{
    public required Guid Id { get; init; }

    public required AnalysisCategory Category { get; init; }

    public required string Description { get; init; }

    public required AnalysisStatus Status { get; init; }

    public string? EvidenceQuote { get; init; }

    public required string Explanation { get; init; }
}
