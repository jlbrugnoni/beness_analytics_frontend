import MainPage from "../../mainPage";
import { useRouter } from "next/router";
import axios from "axios";
import useFetchToken from "@/components/useFetchUserId";
import FormComponent from "@/components/FormComponent";
import Head from "next/head";
import { useEffect, useMemo, useState } from "react";
import { languages } from "@/i18n/translations";
import useI18n from "@/hooks/useI18n";
import LocationScopeSummary from "@/components/LocationScopeSummary";
import AccessSummary from "@/components/AccessSummary";
import { fetchApiRows } from "@/utils/fetchApiRows";
import { capabilityFormFields, emptyFinanceCapabilities, financeCapabilityValues, emptyFeatureCapabilities, featureCapabilityValues, previewUserAccess } from "@/constants/accessCapabilities";


const emptyAccessData = {
    ...emptyFinanceCapabilities,
    ...emptyFeatureCapabilities,
    language: "en",
    groups: [],
    allowed_sites: [],
    allowed_studios: [],
    can_view_money: false,
    can_upload_data: false,
    can_edit_data: false,
    can_reset_data: false,
    can_manage_users: false,
    can_view_admin_logs: false,
};


const UserCreatePage = () => {
    const { t } = useI18n();
    const router = useRouter();
    const token = useFetchToken();
    const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL;
    const [availableGroups, setAvailableGroups] = useState([]);
    const [sites, setSites] = useState([]);
    const [studios, setStudios] = useState([]);

    const authHeaders = useMemo(() => ({
        headers: { Authorization: `Token ${token}` },
    }), [token]);

    useEffect(() => {
        const fetchAccessLookups = async () => {
            try {
                const [groupsResponse, sitesResponse, studiosResponse] = await Promise.all([
                    axios.get(`${backendUrl}/api/data/groups/`, authHeaders),
                    fetchApiRows(`${backendUrl}/api/data/sites/`, authHeaders, backendUrl),
                    fetchApiRows(`${backendUrl}/api/data/studios/`, authHeaders, backendUrl),
                ]);
                setAvailableGroups(groupsResponse.data);
                setSites(sitesResponse);
                setStudios(studiosResponse);
            } catch (err) {
                console.error("Error fetching access lookups", err);
            }
        };

        if (token) fetchAccessLookups();
    }, [token, authHeaders, backendUrl]);

    const validateForm = (formData, setError) => {
        if (formData.password !== formData.password2) {
            setError("Las contraseñas no coinciden.");
            return false;
        }
        return true;
    };

    const buildAccessProfile = (formData) => ({
            ...financeCapabilityValues(formData),
            ...featureCapabilityValues(formData),
            language: formData.language || "en",
            allowed_sites: formData.allowed_sites || [],
            allowed_studios: formData.allowed_studios || [],
            can_view_money: Boolean(formData.can_view_money),
            can_upload_data: Boolean(formData.can_upload_data),
            can_edit_data: Boolean(formData.can_edit_data),
            can_reset_data: Boolean(formData.can_reset_data),
            can_manage_users: Boolean(formData.can_manage_users),
            can_view_admin_logs: Boolean(formData.can_view_admin_logs),
        });

    const handleSubmit = async (formData, setError, setSuccess) => {
        if (!validateForm(formData, setError)) return false;

        try {
            await axios.post(`${backendUrl}/api/data/users/`, {
                first_name: formData.first_name,
                last_name: formData.last_name,
                username: formData.username,
                email: formData.email,
                image: formData.image,
                groups: formData.groups || [],
                password: formData.password,
                access_profile: buildAccessProfile(formData),
            }, authHeaders);

            setSuccess(true);
            setTimeout(() => router.push("/datos/usuarios"), 2000);
        } catch (error) {
            setError(error.response?.data?.detail || error.response?.data?.error || JSON.stringify(error.response?.data || "Error al crear usuario."));
            return false;
        }
    };

    const groupOptions = availableGroups.map((group) => ({ value: group.id, label: group.name }));
    const siteOptions = sites.map((site) => ({ value: site.id, label: site.name }));
    const studioOptions = studios.map((studio) => ({
        value: studio.id,
        label: `${studio.site_name || "Site"} - ${studio.name}`,
    }));

    return (
        <MainPage>
            <Head>
                <title>Beness Analytics | Añadir Usuario</title>
            </Head>
            <FormComponent
                actionName="Añadir"
                entityName="Usuario"
                fields={[
                    { label: "Nombre", name: "first_name" },
                    { label: "Apellido", name: "last_name" },
                    { label: "Nombre de Usuario", name: "username" },
                    { label: "Correo Electronico", name: "email", type: "email" },
                    { label: "Language", name: "language", type: "select", options: languages },
                    { label: "Groups", name: "groups", type: "multiselect", options: groupOptions },
                    { label: t("access.entireSites"), name: "allowed_sites", type: "multiselect", options: siteOptions },
                    { label: t("access.additionalStudios"), name: "allowed_studios", type: "multiselect", options: studioOptions },
                    ...capabilityFormFields(t),
                    { label: "Contraseña", name: "password", type: "password" },
                    { label: "Repetir Contraseña", name: "password2", type: "password" },
                ]}
                initialData={{
                    first_name: "",
                    last_name: "",
                    username: "",
                    email: "",
                    password: "",
                    password2: "",
                    ...emptyAccessData,
                }}
                renderFooter={(data) => <>
                    <LocationScopeSummary data={data} studios={studios} globalAccess={availableGroups.some(g => g.name === "Admin" && (data.groups || []).includes(g.id))} />
                    <AccessSummary preview access={previewUserAccess(data,
                    availableGroups.filter(g => (data.groups || []).includes(g.id)),
                    {superuser: false})} /></>}
                onSubmit={handleSubmit}
                onCancel={() => router.push("/datos/usuarios")}
            />

        </MainPage>
    );
};

export default UserCreatePage;
