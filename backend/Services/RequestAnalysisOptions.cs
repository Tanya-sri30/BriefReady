namespace ProjectAnalyser.Api.Services;

public sealed class RequestAnalysisOptions
{
    public List<RequiredDecision> RequiredDecisions { get; set; } = [];
}

public sealed class RequiredDecision
{
    public string Category { get; set; } = string.Empty;

    public string Description { get; set; } = string.Empty;

    public string EvidencePattern { get; set; } = string.Empty;
}
