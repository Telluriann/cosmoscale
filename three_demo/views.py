from django.shortcuts import render


def index(request):
    return render(request, "three_demo/index.html")
