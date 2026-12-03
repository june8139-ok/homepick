import { supplyPriceTableUrl } from "../../../../../lib/supplyPriceTableUrl";
import { normalizeDetailPages } from "../../../../../lib/apartmentPages";
import { asRecord, updateFirstComeReview } from "../../../../../lib/firstComeReview";
import {
  getAdminAuth,
} from "../../../../../lib/adminAuth";

import {
  NextRequest,
  NextResponse,
} from "next/server";

import {
  revalidateTag,
} from "next/cache";

import {
  supabaseAdmin,
} from "../../../../../lib/supabaseAdmin";

import {
  buildIndexNowUrls,
  submitIndexNow,
} from "../../../../../lib/indexNow";

type JsonRecord = Record<
  string,
  unknown
>;

type SaveApartmentRequest = {
  mode:
    | "create"
    | "edit";

  editingSlug?: string;

  payload: {
    slug: string;
    name: string;
    brand?: string | null;
    builder?: string | null;

    city?: string | null;
    district?: string | null;
    region?: string | null;

    status?: string | null;
    type?: string | null;

    hero_image?: string | null;

    latitude?: number | null;
    longitude?: number | null;

    data: JsonRecord;
  };
};

function isRecord(
  value: unknown
): value is JsonRecord {
  return (
    typeof value ===
      "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function toRecord(
  value: unknown
): JsonRecord {
  return isRecord(value)
    ? value
    : {};
}

function hasPositiveNumber(
  value: unknown
) {
  return (
    typeof value ===
      "number" &&
    Number.isFinite(value) &&
    value > 0
  );
}

/**
 * priceInfo 안에 실제로 사용할 수 있는 가격이 있는지 확인합니다.
 *
 * 새 관리자 데이터가 빈 priceInfo를 보내는 경우,
 * 기존 청약홈 가격을 덮어쓰지 않게 하기 위해 사용합니다.
 */
function hasUsefulPriceInfo(
  value: unknown
) {
  if (!isRecord(value)) {
    return false;
  }

  if (
    hasPositiveNumber(value.apartmentRepresentativePrice) ||
    hasPositiveNumber(value.officetelRepresentativePrice) ||
    hasPositiveNumber(
      value.minimumPrice
    ) ||
    hasPositiveNumber(
      value.maximumPrice
    ) ||
    hasPositiveNumber(
      value.averagePricePerPyeong
    )
  ) {
    return true;
  }

  if (
    !Array.isArray(
      value.units
    ) ||
    value.units.length ===
      0
  ) {
    return false;
  }

  return value.units.some(
    (unit) => {
      if (!isRecord(unit)) {
        return false;
      }

      const hasArea =
        typeof unit.area ===
          "string" &&
        unit.area.trim()
          .length > 0;

      const hasUnitPrice =
        hasPositiveNumber(
          unit.minPrice
        ) ||
        hasPositiveNumber(
          unit.maxPrice
        );

      const hasTypes =
        Array.isArray(
          unit.types
        ) &&
        unit.types.some(
          (type) => {
            if (
              !isRecord(type)
            ) {
              return false;
            }

            return (
              (typeof type.typeName ===
                "string" &&
                type.typeName
                  .trim()
                  .length >
                  0) ||
              hasPositiveNumber(
                type.minPrice
              ) ||
              hasPositiveNumber(
                type.maxPrice
              )
            );
          }
        );

      return (
        hasArea ||
        hasUnitPrice ||
        hasTypes
      );
    }
  );
}

function normalizeForStableJson(
  value: unknown
): unknown {
  if (Array.isArray(value)) {
    return value.map(
      (item): unknown =>
        normalizeForStableJson(item)
    );
  }

  if (isRecord(value)) {
    return Object.keys(value)
      .sort()
      .reduce<JsonRecord>(
        (result, key) => {
          result[key] =
            normalizeForStableJson(
              value[key]
            );

          return result;
        },
        {}
      );
  }

  return value;
}

function stableJson(
  value: unknown
): string {
  return JSON.stringify(
    normalizeForStableJson(value)
  );
}

function changed(
  before: unknown,
  after: unknown
) {
  return (
    stableJson(before) !==
    stableJson(after)
  );
}

function getMeaningfulUpdateType(
  existingValue: unknown,
  incomingValue: unknown
) {
  const existing =
    toRecord(existingValue);

  const incoming =
    toRecord(incomingValue);

  const beforeStage =
    typeof existing.listingStage ===
    "string"
      ? existing.listingStage
      : "";

  const afterStage =
    typeof incoming.listingStage ===
    "string"
      ? incoming.listingStage
      : beforeStage;

  if (
    beforeStage === "subscription" &&
    afterStage === "firstCome"
  ) {
    return "청약 → 선착순";
  }

  if (
    beforeStage &&
    afterStage &&
    beforeStage !== afterStage
  ) {
    return "노출 상태 변경";
  }

  if (
    changed(
      {
        price: existing.price,
        priceDetail:
          existing.priceDetail,
        priceInfo:
          existing.priceInfo,
      },
      {
        price:
          incoming.price ??
          existing.price,
        priceDetail:
          incoming.priceDetail ??
          existing.priceDetail,
        priceInfo:
          incoming.priceInfo ??
          existing.priceInfo,
      }
    )
  ) {
    return "분양가 변경";
  }

  if (
    changed(
      {
        condition:
          existing.condition,
        contractDetails:
          existing.contractDetails,
        evaluation:
          existing.evaluation,
        conditionHistory:
          existing.conditionHistory,
      },
      {
        condition:
          incoming.condition ??
          existing.condition,
        contractDetails:
          incoming.contractDetails ??
          existing.contractDetails,
        evaluation:
          incoming.evaluation ??
          existing.evaluation,
        conditionHistory:
          incoming.conditionHistory ??
          existing.conditionHistory,
      }
    )
  ) {
    return "계약조건 변경";
  }

  if (
    changed(
      existing.subscription,
      incoming.subscription ??
        existing.subscription
    )
  ) {
    return "청약일정 변경";
  }

  if (
    changed(
      {
        moveInDate:
          toRecord(
            existing.projectInfo
          ).moveInDate,
        totalHouseholds:
          toRecord(
            existing.projectInfo
          ).totalHouseholds,
        saleHouseholds:
          toRecord(
            existing.projectInfo
          ).saleHouseholds,
      },
      {
        moveInDate:
          toRecord(
            incoming.projectInfo ??
              existing.projectInfo
          ).moveInDate,
        totalHouseholds:
          toRecord(
            incoming.projectInfo ??
              existing.projectInfo
          ).totalHouseholds,
        saleHouseholds:
          toRecord(
            incoming.projectInfo ??
              existing.projectInfo
          ).saleHouseholds,
      }
    )
  ) {
    return "주요 정보 변경";
  }

  if (changed(normalizeDetailPages(existing.detailPages), normalizeDetailPages(incoming.detailPages ?? existing.detailPages))) {
    return "상세정보 변경";
  }

  return null;
}

function mergeNestedRecord(
  existingValue: unknown,
  incomingValue: unknown
) {
  return {
    ...toRecord(
      existingValue
    ),
    ...toRecord(
      incomingValue
    ),
  };
}

/**
 * 기존 단지 데이터와 관리자 수정 데이터를 병합합니다.
 *
 * 기존에 청약홈에서 가져온 subscription, applyHome,
 * priceInfo, 자동수집 식별값 등은 새 데이터에 없더라도 유지합니다.
 */
function mergeApartmentData(
  existingValue: unknown,
  incomingValue: unknown
): JsonRecord {
  const existingData =
    toRecord(
      existingValue
    );

  const incomingData =
    toRecord(
      incomingValue
    );

  const existingPriceInfo =
    existingData.priceInfo;

  const incomingPriceInfo =
    incomingData.priceInfo;

  const mergedData: JsonRecord = {
    ...existingData,
    ...incomingData,
    detailPages: normalizeDetailPages(incomingData.detailPages ?? existingData.detailPages),

    projectInfo:
      mergeNestedRecord(
        existingData.projectInfo,
        incomingData.projectInfo
      ),

    locationInfo:
      mergeNestedRecord(
        existingData.locationInfo,
        incomingData.locationInfo
      ),

    priceDetail:
      mergeNestedRecord(
        existingData.priceDetail,
        incomingData.priceDetail
      ),

    images:
      mergeNestedRecord(
        existingData.images,
        incomingData.images
      ),
  };

  /**
   * 관리자가 평형별 가격을 실제 입력하거나 수정한 경우에는
   * 새 priceInfo를 저장합니다.
   *
   * 관리자 화면에서 priceInfo가 비어 전달된 경우에는
   * 기존 청약홈 priceInfo를 그대로 보존합니다.
   */
  if (
    hasUsefulPriceInfo(
      incomingPriceInfo
    )
  ) {
    mergedData.priceInfo =
      incomingPriceInfo;
  } else if (
    hasUsefulPriceInfo(
      existingPriceInfo
    )
  ) {
    mergedData.priceInfo =
      existingPriceInfo;
  } else if (
    incomingPriceInfo !==
    undefined
  ) {
    mergedData.priceInfo =
      incomingPriceInfo;
  }

  const incomingPriceFields = toRecord(incomingPriceInfo);
  const existingPriceFields = toRecord(existingPriceInfo);
  if ("supplyPriceTableUrl" in incomingPriceFields || "supplyPriceTableUrl" in existingPriceFields) {
    mergedData.priceInfo = {
      ...toRecord(mergedData.priceInfo),
      supplyPriceTableUrl: supplyPriceTableUrl(
        "supplyPriceTableUrl" in incomingPriceFields
          ? incomingPriceFields.supplyPriceTableUrl
          : existingPriceFields.supplyPriceTableUrl
      ),
    };
  }

  /**
   * 변경이력도 새 데이터가 빈 배열이면 기존 기록을 보존합니다.
   */
  const incomingHistory =
    incomingData.conditionHistory;

  const existingHistory =
    existingData.conditionHistory;

  if (
    Array.isArray(
      incomingHistory
    ) &&
    incomingHistory.length >
      0
  ) {
    mergedData.conditionHistory =
      incomingHistory;
  } else if (
    Array.isArray(
      existingHistory
    )
  ) {
    mergedData.conditionHistory =
      existingHistory;
  }

  // 일반 편집 화면의 오래된 값이 전용 확인 기록을 덮어쓰지 않게 보호합니다.
  if (existingData.firstComeReview !== undefined) {
    mergedData.firstComeReview = existingData.firstComeReview;
  } else {
    delete mergedData.firstComeReview;
  }
  if (incomingData.listingStage === "firstCome" && typeof existingData.listingStage === "string" && existingData.listingStage !== "firstCome") {
    const confirmed = updateFirstComeReview(mergedData, "confirmed", 30, "관리자 수정으로 선착순 전환 확인");
    const review = asRecord(confirmed.firstComeReview);
    review.firstComeStartedAt = review.lastConfirmedAt;
    mergedData.firstComeReview = review;
  }
  return mergedData;
}

async function notifySavedApartment({
  slug,
  region,
  isPublished,
}: {
  slug: string;
  region?: string | null;
  isPublished: boolean;
}) {
  if (!isPublished) {
    return;
  }

  const result =
    await submitIndexNow(
      buildIndexNowUrls({
        slug,
        region,
      })
    );

  if (
    !result.skipped &&
    result.submitted ===
      0
  ) {
    console.error(
      "관리자 저장 후 IndexNow 전송 실패:",
      result
    );
  }
}

export async function POST(
  request: NextRequest
) {
  try {
    const auth =
      await getAdminAuth();

    if (!auth.ok) {
      return NextResponse.json(
        {
          message:
            auth.message,
        },
        {
          status:
            auth.status,
        }
      );
    }

    const body =
      (await request.json()) as
        SaveApartmentRequest;

    const {
      mode,
      editingSlug,
      payload,
    } = body;

    if (
      mode !== "create" &&
      mode !== "edit"
    ) {
      return NextResponse.json(
        {
          message:
            "잘못된 저장 방식입니다.",
        },
        {
          status: 400,
        }
      );
    }

    if (
      !payload?.slug?.trim() ||
      !payload?.name?.trim()
    ) {
      return NextResponse.json(
        {
          message:
            "단지명과 URL 주소가 필요합니다.",
        },
        {
          status: 400,
        }
      );
    }

    if (
      !isRecord(
        payload.data
      )
    ) {
      return NextResponse.json(
        {
          message:
            "저장할 단지 데이터 형식이 올바르지 않습니다.",
        },
        {
          status: 400,
        }
      );
    }

    if (
      mode === "edit" &&
      !editingSlug
    ) {
      return NextResponse.json(
        {
          message:
            "수정할 단지의 기존 URL 주소가 없습니다.",
        },
        {
          status: 400,
        }
      );
    }

    const materialSource = payload.data.materialSource;
    const materialDate = payload.data.materialDate;
    if (materialSource !== undefined) {
      if (typeof materialSource !== "string" || materialSource.trim().length > 120) {
        return NextResponse.json({ message: "자료 출처는 120자 이내로 입력해 주세요." }, { status: 400 });
      }
      payload.data.materialSource = materialSource.trim();
    }
    if (materialDate !== undefined) {
      const value = typeof materialDate === "string" ? materialDate.trim() : null;
      const date = value ? new Date(value + "T00:00:00Z") : null;
      if (value === null || (value && (
        !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
        !date || !Number.isFinite(date.getTime()) ||
        date.toISOString().slice(0, 10) !== value
      ))) {
        return NextResponse.json({ message: "자료 기준일은 YYYY-MM-DD 형식의 실제 날짜로 입력해 주세요." }, { status: 400 });
      }
      payload.data.materialDate = value;
    }

    if (Object.hasOwn(payload.data, "noticeParentSlug") || mode === "edit") {
      const parentSlug = payload.data.noticeParentSlug;
      if (parentSlug !== undefined && typeof parentSlug !== "string") {
        return NextResponse.json({ message: "대표 단지 주소를 확인해 주세요." }, { status: 400 });
      }

      const parent = typeof parentSlug === "string" ? parentSlug.trim() : "";
      if (typeof parentSlug === "string") payload.data.noticeParentSlug = parent;
      if (parent) {
        if (parent === payload.slug.trim() || parent === editingSlug) {
          return NextResponse.json({ message: "현재 공고를 자기 자신에 연결할 수 없습니다." }, { status: 400 });
        }
        const { data: target, error } = await supabaseAdmin
          .from("apartments").select("data").eq("slug", parent).eq("is_published", true).maybeSingle();
        if (error) throw new Error("대표 단지 조회 실패", { cause: error });
        if (!target || toRecord(target.data).noticeParentSlug) {
          return NextResponse.json({ message: "다른 단지에 연결되지 않은 공개 대표 페이지를 입력해 주세요." }, { status: 400 });
        }
      }
      if (mode === "edit" && editingSlug && (parent || payload.slug.trim() !== editingSlug)) {
        const { data: children, error } = await supabaseAdmin
          .from("apartments").select("slug").contains("data", { noticeParentSlug: editingSlug }).limit(1);
        if (error) throw new Error("연결된 공고 조회 실패", { cause: error });
        if (children?.length) {
          return NextResponse.json({ message: "연결된 공고가 있어 대표 페이지의 주소나 연결 대상을 바꿀 수 없습니다." }, { status: 409 });
        }
      }
    }

    /*
     * 기존 단지 수정
     */
    if (
      mode === "edit"
    ) {
      const {
        data:
          existingApartment,
        error:
          existingError,
      } =
        await supabaseAdmin
          .from(
            "apartments"
          )
          .select(
            `
              id,
              slug,
              name,
              is_published,
              updated_at,
              source,
              applyhome_id,
              is_auto_created,
              manual_override,
              data
            `
          )
          .eq(
            "slug",
            editingSlug
          )
          .maybeSingle();

      if (
        existingError
      ) {
        console.error(
          "기존 단지 조회 오류:",
          existingError
        );

        return NextResponse.json(
          {
            message:
              existingError.message,
          },
          {
            status: 500,
          }
        );
      }

      if (
        !existingApartment
      ) {
        return NextResponse.json(
          {
            message:
              "수정할 단지를 찾을 수 없습니다.",
          },
          {
            status: 404,
          }
        );
      }

      const isApplyHomeApartment =
        existingApartment.source ===
          "applyhome" ||
        Boolean(
          existingApartment.applyhome_id
        ) ||
        Boolean(
          existingApartment.is_auto_created
        );

      const meaningfulUpdateType =
        getMeaningfulUpdateType(
          existingApartment.data,
          payload.data
        );

      const mergedData =
        mergeApartmentData(
          existingApartment.data,
          payload.data
        );

      mergedData.editorialUpdatedAt = new Date().toISOString();

      if (meaningfulUpdateType) {
        mergedData.lastMeaningfulUpdateAt =
          new Date().toISOString();

        mergedData.lastUpdateType =
          meaningfulUpdateType;
      }

      /*
       * 청약홈 자동등록 단지를 관리자가 수정하면
       * 이후 동기화에서 상태·계약조건·수동 입력값을
       * 덮어쓰지 않도록 수동 수정 플래그를 남깁니다.
       */
      if (
        isApplyHomeApartment
      ) {
        mergedData.manualOverride =
          true;
      }

      const updatePayload: JsonRecord = {
        ...payload,

        /*
         * 기존 데이터와 신규 데이터를 병합합니다.
         */
        data:
          mergedData,

        /*
         * 관리자 수정화면에서는 공개 상태를 바꾸지 않습니다.
         */
        is_published:
          existingApartment.is_published,

        updated_at:
          new Date().toISOString(),
      };

      if (
        isApplyHomeApartment
      ) {
        updatePayload.manual_override =
          true;
      }

      let updateQuery = supabaseAdmin.from("apartments").update(updatePayload).eq("id", existingApartment.id);
      updateQuery = existingApartment.updated_at
        ? updateQuery.eq("updated_at", existingApartment.updated_at)
        : updateQuery.is("updated_at", null);
      const { data: updatedApartment, error: updateError } = await updateQuery
        .select("id, slug, name, status, is_published, data").single();

      if (updateError?.code === "PGRST116") {
        return NextResponse.json({ message: "다른 변경이 먼저 저장되었습니다. 입력 내용을 보관하고 새로고침한 뒤 다시 저장해 주세요." }, { status: 409 });
      }
      if (
        updateError
      ) {
        console.error(
          "단지 수정 오류:",
          updateError
        );

        return NextResponse.json(
          {
            message:
              updateError.message,
          },
          {
            status: 500,
          }
        );
      }

      await notifySavedApartment({
        slug:
          updatedApartment.slug,
        region:
          typeof mergedData.cityName ===
            "string"
            ? mergedData.cityName
            : payload.city ??
              payload.region,
        isPublished:
          Boolean(
            updatedApartment.is_published
          ),
      });

      revalidateTag(
        "apartments",
        "max"
      );

      return NextResponse.json({
        message:
          "단지 정보가 수정되었습니다.",

        apartment:
          updatedApartment,
      });
    }

    /*
     * 신규 단지 등록
     */
    const createdData =
      toRecord(
        payload.data
      );

    const createdAt =
      new Date().toISOString();

    createdData.editorialUpdatedAt = createdAt;
    createdData.detailPages = normalizeDetailPages(createdData.detailPages);
    delete createdData.firstComeReview;
    if (createdData.listingStage === "firstCome") {
      const confirmed = updateFirstComeReview(createdData, "confirmed", 30, "선착순 신규 등록 확인");
      // 신규 등록일은 실제 선착순 전환일과 다를 수 있습니다.
      createdData.firstComeReview = confirmed.firstComeReview;
    }
    createdData.lastMeaningfulUpdateAt =
      createdAt;

    createdData.lastUpdateType =
      "신규 등록";

    const {
      data:
        createdApartment,
      error:
        createError,
    } =
      await supabaseAdmin
        .from(
          "apartments"
        )
        .insert({
          ...payload,

          data: {
            ...createdData,
            source:
              createdData.source ??
              "manual",
            isAutoCreated:
              false,
          },

          source:
            "manual",

          is_auto_created:
            false,

          manual_override:
            true,

          is_published:
            false,
        })
        .select(
          `
            id,
            slug,
            name,
            status,
            is_published,
            data
          `
        )
        .single();

    if (
      createError
    ) {
      console.error(
        "신규 단지 등록 오류:",
        createError
      );

      return NextResponse.json(
        {
          message:
            createError.code ===
            "23505"
              ? "같은 URL 주소의 단지가 이미 등록되어 있습니다."
              : createError.message,
        },
        {
          status:
            createError.code ===
            "23505"
              ? 409
              : 500,
        }
      );
    }

    /*
     * 관리자 신규 단지는 기본적으로 비공개로 저장되므로
     * 공개 전에는 IndexNow에 전송하지 않습니다.
     * 공개 처리 API에서 전송해야 합니다.
     */
    if (
      createdApartment.is_published
    ) {
      await notifySavedApartment({
        slug:
          createdApartment.slug,
        region:
          typeof createdData.cityName ===
            "string"
            ? createdData.cityName
            : payload.city ??
              payload.region,
        isPublished: true,
      });
    }

    revalidateTag(
      "apartments",
      "max"
    );

    return NextResponse.json({
      message:
        "신규 단지가 등록되었습니다.",

      apartment:
        createdApartment,
    });
  } catch (error) {
    console.error(
      "관리자 단지 저장 API 오류:",
      error
    );

    return NextResponse.json(
      {
        message:
          error instanceof Error
            ? error.message
            : "단지 저장 중 오류가 발생했습니다.",
      },
      {
        status: 500,
      }
    );
  }
}

