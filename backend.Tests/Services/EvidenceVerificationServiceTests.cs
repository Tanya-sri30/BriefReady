using ProjectAnalyser.Api.Models;
using ProjectAnalyser.Api.Services;
using Xunit;

namespace ProjectAnalyser.Api.Tests.Services;

public sealed class EvidenceVerificationServiceTests
{
    private readonly EvidenceVerificationService _service = new();

    [Fact]
    public void Verify_KeepsConfirmedPointWithValidExactQuote()
    {
        const string request = "Please create a dashboard for the sales team.";
        const string quote = "create a dashboard";

        var result = VerifyOne(request, AnalysisStatus.Confirmed, quote);

        Assert.Equal(AnalysisStatus.Confirmed, result.Status);
        Assert.Equal(quote, result.EvidenceQuote);
    }

    [Fact]
    public void Verify_ReclassifiesIncorrectQuoteAsMissing()
    {
        const string request = "Please create a dashboard.";

        var result = VerifyOne(request, AnalysisStatus.Confirmed, "build a dashboard");

        AssertMissingWithoutEvidence(result);
    }

    [Fact]
    public void Verify_ReclassifiesUnclearPointWithMissingQuoteAsMissing()
    {
        const string request = "Please create a dashboard.";

        var result = VerifyOne(request, AnalysisStatus.Unclear, null);

        AssertMissingWithoutEvidence(result);
    }

    [Fact]
    public void Verify_ReclassifiesPointWithEmptyQuoteAsMissing()
    {
        const string request = "Please create a dashboard.";

        var result = VerifyOne(request, AnalysisStatus.Unclear, string.Empty);

        AssertMissingWithoutEvidence(result);
    }

    [Fact]
    public void Verify_AcceptsQuoteContainingPunctuationExactly()
    {
        const string request = "Deliver the report, please.";
        const string quote = "report, please.";

        var result = VerifyOne(request, AnalysisStatus.Confirmed, quote);

        Assert.Equal(AnalysisStatus.Confirmed, result.Status);
        Assert.Equal(quote, result.EvidenceQuote);
    }

    [Fact]
    public void Verify_AcceptsQuoteContainingMultipleWordsExactly()
    {
        const string request = "The client needs a mobile application with search functionality.";
        const string quote = "mobile application with search";

        var result = VerifyOne(request, AnalysisStatus.Unclear, quote);

        Assert.Equal(AnalysisStatus.Unclear, result.Status);
        Assert.Equal(quote, result.EvidenceQuote);
    }

    [Fact]
    public void Verify_AcceptsQuoteContainingOriginalLineBreaksExactly()
    {
        const string request = "Build a dashboard\r\nand include analytics.";
        const string quote = "dashboard\r\nand include";

        var result = VerifyOne(request, AnalysisStatus.Confirmed, quote);

        Assert.Equal(AnalysisStatus.Confirmed, result.Status);
        Assert.Equal(quote, result.EvidenceQuote);
    }

    [Fact]
    public void Verify_ClearsEvidenceFromMissingPoint()
    {
        const string request = "Build a dashboard.";

        var result = VerifyOne(request, AnalysisStatus.Missing, "Build a dashboard.");

        Assert.Equal(AnalysisStatus.Missing, result.Status);
        Assert.Null(result.EvidenceQuote);
    }

    private AnalysisPoint VerifyOne(
        string originalRequest,
        AnalysisStatus status,
        string? evidenceQuote)
    {
        var point = new AnalysisPoint
        {
            Id = Guid.NewGuid(),
            Category = AnalysisCategory.Deliverables,
            Description = "Dashboard deliverable",
            Status = status,
            EvidenceQuote = evidenceQuote,
            Explanation = "Test explanation"
        };

        return Assert.Single(_service.Verify(originalRequest, [point]));
    }

    private static void AssertMissingWithoutEvidence(AnalysisPoint point)
    {
        Assert.Equal(AnalysisStatus.Missing, point.Status);
        Assert.Null(point.EvidenceQuote);
    }
}
