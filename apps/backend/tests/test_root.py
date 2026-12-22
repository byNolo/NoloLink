def test_root_redirects_bnlo_ca_to_bynolo_ca(client):
    response = client.get("/", headers={"host": "bnlo.ca"}, follow_redirects=False)

    assert response.status_code == 301
    assert response.headers["location"] == "https://bynolo.ca"


def test_root_keeps_api_welcome_for_other_hosts(client):
    response = client.get("/")

    assert response.status_code == 200
    assert response.json() == {"message": "Welcome to NoloLink API"}
