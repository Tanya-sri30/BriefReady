using ProjectAnalyser.Api.Models;

namespace ProjectAnalyser.Api.Services;

public sealed class EvidenceVerificationService
{
    public IReadOnlyList<AnalysisPoint> Verify(
        string originalRequest,
        IEnumerable<AnalysisPoint> analysisPoints)
    {
        ArgumentNullException.ThrowIfNull(originalRequest);
        ArgumentNullException.ThrowIfNull(analysisPoints);

        return analysisPoints
            .Select(point => VerifyPoint(originalRequest, point))
            .ToArray();
    }

    private static AnalysisPoint VerifyPoint(string originalRequest, AnalysisPoint point)
    {
        ArgumentNullException.ThrowIfNull(point);

        if (point.Status == AnalysisStatus.Missing)
        {
            return Copy(point, AnalysisStatus.Missing, null, point.Explanation);
        }

        var evidenceQuote = point.EvidenceQuote;
        if (!string.IsNullOrWhiteSpace(evidenceQuote)
            && originalRequest.Contains(evidenceQuote, StringComparison.Ordinal))
        {
            return Copy(point, point.Status, evidenceQuote, point.Explanation);
        }

        return Copy(
            point,
            AnalysisStatus.Missing,
            null,
            "No exact supporting quote could be verified in the original request, so this item is marked Missing.");
    }

    private static AnalysisPoint Copy(
        AnalysisPoint point,
        AnalysisStatus status,
        string? evidenceQuote,
        string explanation) =>
        new()
        {
            Id = point.Id,
            Category = point.Category,
            Description = point.Description,
            Status = status,
            EvidenceQuote = evidenceQuote,
            Explanation = explanation
        };
}
