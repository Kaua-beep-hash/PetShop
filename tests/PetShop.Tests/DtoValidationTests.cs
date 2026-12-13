using System.ComponentModel.DataAnnotations;
using PetShop.Application.Dtos;

namespace PetShop.Tests;

public class DtoValidationTests
{
    private static bool IsValid(object dto) =>
        Validator.TryValidateObject(dto, new ValidationContext(dto), new List<ValidationResult>(), validateAllProperties: true);

    [Theory]
    [InlineData("61999990000")]
    [InlineData("(61) 99999-0000")]
    [InlineData("+55 61 99999-0000")]
    public void Tutor_ValidPhone_IsAccepted(string phone) =>
        Assert.True(IsValid(new TutorRequest { Name = "Maria", Phone = phone }));

    [Theory]
    [InlineData("abcdefgh")]
    [InlineData("1234567")]
    [InlineData("6199999<script>")]
    public void Tutor_InvalidPhone_IsRejected(string phone) =>
        Assert.False(IsValid(new TutorRequest { Name = "Maria", Phone = phone }));

    [Theory]
    [InlineData("semnumero")]
    [InlineData("12345678")]
    [InlineData("a1")]
    public void Register_WeakPassword_IsRejected(string password) =>
        Assert.False(IsValid(new RegisterRequest { Name = "Ana", Email = "ana@petshop.com", Password = password }));

    [Fact]
    public void Register_StrongPassword_IsAccepted() =>
        Assert.True(IsValid(new RegisterRequest { Name = "Ana", Email = "ana@petshop.com", Password = "Senha@123" }));

    [Theory]
    [InlineData(4)]
    [InlineData(481)]
    public void ServiceItem_DurationOutOfRange_IsRejected(int minutes) =>
        Assert.False(IsValid(new ServiceItemRequest { Name = "Banho", Price = 10m, DurationMinutes = minutes }));

    [Fact]
    public void ServiceItem_ZeroPrice_IsRejected() =>
        Assert.False(IsValid(new ServiceItemRequest { Name = "Banho", Price = 0m, DurationMinutes = 30 }));
}
